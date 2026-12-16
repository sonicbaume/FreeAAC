import {
  KOKORO_SAMPLE_RATE,
  REVERB_SAMPLE_RATE,
  SUPERTONIC_SAMPLE_RATE,
  models,
  speech,
  useTextToSpeech,
  type KokoroTtsModel,
  type ReverbLanguage,
  type ReverbTtsModel,
  type SupertonicTtsModel,
} from "react-native-executorch"
import { SpeechEngine, SpeechOptions } from "../stores/prefs"
import {
  getKokoroLanguageKey,
  getKokoroVoice,
  getReverbVoice,
  getSupertonicVoice,
  reverbLanguages,
  supertonicLanguages,
  type KokoroLanguageKey,
} from "./ttsModels"
import { ExecuTorchTtsModel, TtsChunk } from "./types"

type SupertonicLanguage = (typeof speech.SUPERTONIC_SUPPORTED_LANGUAGES)[number]
type RawSynthesize = (text: string, options: object) => AsyncGenerator<TtsChunk>

// DEFAULT picks the Core ML export on iOS devices and XNNPACK elsewhere.
const kokoroModels: Record<KokoroLanguageKey, KokoroTtsModel<string>> = {
  EN_US: models.textToSpeech.KOKORO.EN_US.DEFAULT,
  EN_GB: models.textToSpeech.KOKORO.EN_GB.DEFAULT,
  ES: models.textToSpeech.KOKORO.ES.DEFAULT,
  FR: models.textToSpeech.KOKORO.FR.DEFAULT,
  IT: models.textToSpeech.KOKORO.IT.DEFAULT,
  PT: models.textToSpeech.KOKORO.PT.DEFAULT,
  HI: models.textToSpeech.KOKORO.HI.DEFAULT,
  PL: models.textToSpeech.KOKORO.PL.DEFAULT,
  DE: models.textToSpeech.KOKORO.DE.DEFAULT,
  ZH: models.textToSpeech.KOKORO.ZH.DEFAULT,
}

const supertonicModel: SupertonicTtsModel<string> =
  models.textToSpeech.SUPERTONIC.DEFAULT

// Reverb only needs the codec encoder for voice cloning (encodeVoice), which
// the app doesn't use. Dropping it avoids downloading an extra 135-176 MB.
const reverbDefault = models.textToSpeech.REVERB.DEFAULT
const reverbModel: ReverbTtsModel<string> = {
  name: reverbDefault.name,
  modelPaths: {
    backbone: reverbDefault.modelPaths.backbone,
    codecDecoder: reverbDefault.modelPaths.codecDecoder,
  },
  tokenizerPath: reverbDefault.tokenizerPath,
  voices: reverbDefault.voices,
}

type TtsConfig =
  | KokoroTtsModel<string>
  | SupertonicTtsModel<string>
  | ReverbTtsModel<string>

const getModelConfig = (options: SpeechOptions): TtsConfig => {
  switch (options.engine) {
    case "kokoro": {
      const language =
        options.language ?? getKokoroVoice(options.voice).language
      return kokoroModels[getKokoroLanguageKey(language)]
    }
    case "reverb":
      return reverbModel
    case "supertonic":
    default:
      return supertonicModel
  }
}

// useTextToSpeech can briefly keep the previous resource/model for a render
// after the config changes. Only treat the model as ready when its resolved
// config actually matches the one we asked for.
const configMatchesResource = (
  config: TtsConfig,
  resource: TtsConfig | undefined,
) => {
  if (!resource || resource.name !== config.name) return false
  if (config.name === "kokoro" && resource.name === "kokoro") {
    return (
      config.phonemizer.lang === resource.phonemizer.lang &&
      Object.keys(config.voices).join(",") ===
        Object.keys(resource.voices).join(",")
    )
  }
  return true
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

/**
 * Splits a requested speaking rate into a speed the model accepts and a
 * playback-rate multiplier for the remainder. Supertonic only allows 0.8-1.2
 * and Reverb cuts off words above 1.0, so extreme rates are applied during
 * playback (with pitch correction) instead.
 */
const splitRate = (engine: SpeechEngine, rate: number) => {
  if (engine === "kokoro") {
    return { speed: clamp(rate, 0.1, 3), playbackRate: 1 }
  }
  if (engine === "supertonic") {
    const speed = clamp(rate, 0.8, 1.2)
    return { speed, playbackRate: rate / speed }
  }
  const speed = clamp(rate, 0.5, 1)
  return { speed, playbackRate: rate / speed }
}

const withPlaybackRate = (
  stream: AsyncGenerator<TtsChunk>,
  playbackRate: number,
): AsyncGenerator<TtsChunk> => {
  if (playbackRate === 1) return stream
  return (async function* () {
    for await (const chunk of stream) {
      yield { ...chunk, playbackRate }
    }
  })()
}

export const useTts = (options: SpeechOptions): ExecuTorchTtsModel => {
  const engine = options.engine
  const config = getModelConfig(options)
  const tts = useTextToSpeech(config as unknown as KokoroTtsModel<string>, {
    preventLoad: engine === "device",
  })
  const resource = tts.resource as unknown as TtsConfig | undefined
  const isReady = tts.isReady && configMatchesResource(config, resource)
  const rawSynthesize =
    isReady ?
      (tts.synthesize as unknown as RawSynthesize | undefined)
    : undefined

  const supertonicLanguage =
    supertonicLanguages.find((l) => l.code === options.language)?.code ?? "en"
  const reverbLanguage =
    reverbLanguages.find((l) => l.code === options.language)?.code ?? "en"

  const synthesize =
    rawSynthesize && engine !== "device" ?
      (text: string, rate: number): AsyncGenerator<TtsChunk> => {
        const { speed, playbackRate } = splitRate(engine, rate)
        if (engine === "kokoro") {
          const voice = getKokoroVoice(options.voice, options.language)
          return withPlaybackRate(
            rawSynthesize(text, { voice: voice.identifier, speed }),
            playbackRate,
          )
        }
        if (engine === "reverb") {
          const voice = getReverbVoice(options.voice, reverbLanguage)
          return withPlaybackRate(
            rawSynthesize(text, {
              voice: voice.identifier,
              language: reverbLanguage as ReverbLanguage,
              speed,
              // Trimming 0.2s off the end cuts into the last word at faster rates.
              postprocess: { endCut: 0 },
            }),
            playbackRate,
          )
        }
        const voice = getSupertonicVoice(options.voice)
        return withPlaybackRate(
          rawSynthesize(text, {
            voiceStyle: voice.identifier,
            speed,
            lang: supertonicLanguage as SupertonicLanguage,
          }),
          playbackRate,
        )
      }
    : undefined

  const sampleRate =
    engine === "supertonic" ? SUPERTONIC_SAMPLE_RATE
    : engine === "reverb" ? REVERB_SAMPLE_RATE
    : KOKORO_SAMPLE_RATE

  return {
    error: tts.error,
    isReady,
    downloadProgress: tts.downloadProgress / 100,
    sampleRate,
    synthesize,
    synthesizeStop: isReady ? tts.synthesizeStop : undefined,
  }
}
