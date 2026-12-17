export const REVERB_SAMPLE_RATE = 24000
export const REVERB_FRAME_RATE = 25
export const REVERB_CODEBOOKS = 8
export const MIN_VOICE_SECONDS = 1
export const MAX_VOICE_SECONDS = 20
export const MIN_VOICE_FRAMES = MIN_VOICE_SECONDS * REVERB_FRAME_RATE
export const MAX_VOICE_FRAMES = MAX_VOICE_SECONDS * REVERB_FRAME_RATE

/** Plain-data voice produced by Reverb's encodeVoice(). */
export type EncodedVoice = {
  codes: BigInt64Array
  transcript: string
  language: string
  speechFrames?: number
}

/** JSON/MMKV-safe representation of an encoded voice. */
export type StoredVoice = {
  id: string
  name: string
  language: string
  transcript: string
  codes: number[]
  speechFrames?: number
  createdAt: number
}

export const isValidVoiceFrames = (frames: number) =>
  Number.isInteger(frames) &&
  frames >= MIN_VOICE_FRAMES &&
  frames <= MAX_VOICE_FRAMES

export const isStoredVoice = (value: unknown): value is StoredVoice => {
  if (!value || typeof value !== "object") return false
  const voice = value as Partial<StoredVoice>
  if (
    typeof voice.id !== "string" ||
    !voice.id ||
    typeof voice.name !== "string" ||
    typeof voice.language !== "string" ||
    !voice.language ||
    typeof voice.transcript !== "string" ||
    !voice.transcript.trim() ||
    !Array.isArray(voice.codes) ||
    voice.codes.length === 0 ||
    voice.codes.length % REVERB_CODEBOOKS !== 0 ||
    typeof voice.createdAt !== "number" ||
    !Number.isFinite(voice.createdAt)
  ) {
    return false
  }
  if (
    !voice.codes.every(
      (code) => typeof code === "number" && Number.isInteger(code) && code >= 0,
    )
  ) {
    return false
  }
  const frames = voice.codes.length / REVERB_CODEBOOKS
  if (
    voice.speechFrames !== undefined &&
    (!Number.isInteger(voice.speechFrames) ||
      voice.speechFrames <= 0 ||
      voice.speechFrames > frames)
  ) {
    return false
  }
  return true
}

export const serializeVoice = (
  voice: EncodedVoice,
  meta: { id: string; name: string; createdAt: number },
): StoredVoice => {
  if (
    !(voice.codes instanceof BigInt64Array) ||
    voice.codes.length === 0 ||
    voice.codes.length % REVERB_CODEBOOKS !== 0
  ) {
    throw new Error("Invalid encoded voice codes")
  }
  if (!voice.transcript.trim()) throw new Error("Voice transcript is empty")
  if (!voice.language) throw new Error("Voice language is empty")
  const stored: StoredVoice = {
    id: meta.id,
    name: meta.name.trim() || "My voice",
    language: voice.language,
    transcript: voice.transcript,
    codes: Array.from(voice.codes, (code) => {
      const value = Number(code)
      if (!Number.isSafeInteger(value) || value < 0) {
        throw new Error("Voice codes must be non-negative safe integers")
      }
      return value
    }),
    ...(voice.speechFrames === undefined ?
      {}
    : { speechFrames: voice.speechFrames }),
    createdAt: meta.createdAt,
  }
  if (!isStoredVoice(stored)) throw new Error("Invalid stored voice")
  return stored
}

export const deserializeVoice = (voice: StoredVoice): EncodedVoice => {
  if (!isStoredVoice(voice)) throw new Error("Invalid stored voice")
  return {
    codes: BigInt64Array.from(voice.codes.map((code) => BigInt(code))),
    transcript: voice.transcript,
    language: voice.language,
    ...(voice.speechFrames === undefined ?
      {}
    : { speechFrames: voice.speechFrames }),
  }
}

export const concatFloat32 = (chunks: Float32Array[]): Float32Array => {
  const length = chunks.reduce((total, chunk) => total + chunk.length, 0)
  const out = new Float32Array(length)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

/** Linear resampling to Reverb's 24 kHz mono PCM. */
export const resampleMono = (
  samples: Float32Array,
  sourceSampleRate: number,
  targetSampleRate: number = REVERB_SAMPLE_RATE,
): Float32Array => {
  if (
    samples.length === 0 ||
    sourceSampleRate === targetSampleRate ||
    sourceSampleRate <= 0
  ) {
    return samples
  }
  const ratio = sourceSampleRate / targetSampleRate
  const length = Math.max(1, Math.round(samples.length / ratio))
  const out = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const position = i * ratio
    const lower = Math.floor(position)
    const upper = Math.min(lower + 1, samples.length - 1)
    const fraction = position - lower
    out[i] = samples[lower] * (1 - fraction) + samples[upper] * fraction
  }
  return out
}
