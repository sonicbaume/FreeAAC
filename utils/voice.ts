import i18n from "./i18n"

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
    throw new Error(i18n.t("errors.invalidEncodedVoiceCodes"))
  }
  if (!voice.transcript.trim())
    throw new Error(i18n.t("errors.voiceTranscriptEmpty"))
  if (!voice.language) throw new Error(i18n.t("errors.voiceLanguageEmpty"))
  const stored: StoredVoice = {
    id: meta.id,
    name: meta.name.trim() || i18n.t("cloneVoice.voiceNamePlaceholder"),
    language: voice.language,
    transcript: voice.transcript,
    codes: Array.from(voice.codes, (code) => {
      const value = Number(code)
      if (!Number.isSafeInteger(value) || value < 0) {
        throw new Error(i18n.t("errors.voiceCodesNonNegative"))
      }
      return value
    }),
    ...(voice.speechFrames === undefined ?
      {}
    : { speechFrames: voice.speechFrames }),
    createdAt: meta.createdAt,
  }
  if (!isStoredVoice(stored))
    throw new Error(i18n.t("errors.invalidStoredVoice"))
  return stored
}

export const deserializeVoice = (voice: StoredVoice): EncodedVoice => {
  if (!isStoredVoice(voice))
    throw new Error(i18n.t("errors.invalidStoredVoice"))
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

/**
 * Peak-normalises mono audio so the loudest sample reaches targetPeak.
 * Returns the input unchanged when it is empty or silent.
 */
export const normalizeAudio = (
  samples: Float32Array,
  targetPeak: number = 0.95,
): Float32Array => {
  if (samples.length === 0) return samples
  let peak = 0
  for (let i = 0; i < samples.length; i++) {
    const value = Math.abs(samples[i])
    if (value > peak) peak = value
  }
  if (peak === 0) return samples
  const gain = targetPeak / peak
  if (Math.abs(gain - 1) < 1e-6) return samples
  const out = new Float32Array(samples.length)
  for (let i = 0; i < samples.length; i++) {
    out[i] = samples[i] * gain
  }
  return out
}
