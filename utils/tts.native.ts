import {
  KOKORO_SAMPLE_RATE,
  REVERB_SAMPLE_RATE,
  SUPERTONIC_SAMPLE_RATE,
  getResourceCachePath,
  models,
  speech,
  useTextToSpeech,
  type KokoroTtsModel,
  type ReverbLanguage,
  type ReverbTtsModel,
  type SupertonicTtsModel,
} from "react-native-executorch"
import { Paths } from "expo-file-system"
import { useMemo } from "react"
import { SpeechEngine, SpeechOptions } from "../stores/prefs"
import i18n from "./i18n"
import { useVoicesStore } from "../stores/voices"
import {
  getKokoroLanguageKey,
  getKokoroVoice,
  getReverbVoice,
  getSupertonicVoice,
  reverbLanguages,
  supertonicLanguages,
} from "./ttsModels"
import { ExecuTorchTtsModel, TtsChunk } from "./types"
import { deserializeVoice, type EncodedVoice } from "./voice"

export {
  getAvailableEngines,
  getEngineLanguages,
  getModelVoices,
} from "./ttsModels"
export {
  getTtsModelDownloadSizeMB,
  type NeuralSpeechEngine,
} from "./ttsModelSizes"

type SupertonicLanguage = (typeof speech.SUPERTONIC_SUPPORTED_LANGUAGES)[number]
type RawSynthesize = (text: string, options: object) => AsyncGenerator<TtsChunk>
type RawEncodeVoice = (
  audio: Float32Array,
  transcript: string,
  language: string,
) => Promise<EncodedVoice>

// DEFAULT picks the Core ML export on iOS devices and XNNPACK elsewhere.
type KokoroModelGroup = {
  DEFAULT: KokoroTtsModel<string>
}
const kokoroModels = models.textToSpeech.KOKORO as unknown as Record<
  string,
  KokoroModelGroup
>

const supertonicModel: SupertonicTtsModel<string> =
  models.textToSpeech.SUPERTONIC.DEFAULT

// Preset-only Reverb omits the codec encoder to avoid downloading an extra
// 135-176 MB; the cloned engine includes it because encodeVoice needs it.
const reverbDefault = models.textToSpeech.REVERB.DEFAULT
const reverbPresetModel: ReverbTtsModel<string> = {
  name: reverbDefault.name,
  modelPaths: {
    backbone: reverbDefault.modelPaths.backbone,
    codecDecoder: reverbDefault.modelPaths.codecDecoder,
  },
  tokenizerPath: reverbDefault.tokenizerPath,
  voices: reverbDefault.voices,
}
const reverbCloneModel: ReverbTtsModel<string> = {
  name: reverbDefault.name,
  modelPaths: reverbDefault.modelPaths,
  tokenizerPath: reverbDefault.tokenizerPath,
  voices: reverbDefault.voices,
}

type TtsConfig =
  | KokoroTtsModel<string>
  | SupertonicTtsModel<string>
  | ReverbTtsModel<string>

const getModelConfig = (
  options: SpeechOptions,
  language: string,
): TtsConfig => {
  switch (options.engine) {
    case "kokoro": {
      const voice = getKokoroVoice(options.voice, language)
      const languageKey = voice.kokoroLanguage ?? getKokoroLanguageKey(language)
      return (
        kokoroModels[languageKey]?.DEFAULT ??
        kokoroModels[Object.keys(kokoroModels)[0]].DEFAULT
      )
    }
    case "reverb":
      return reverbPresetModel
    case "cloned":
      return reverbCloneModel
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
  if (config.name === "reverb" && resource.name === "reverb") {
    return (
      Object.keys(config.modelPaths).sort().join(",") ===
        Object.keys(resource.modelPaths).sort().join(",") &&
      Object.keys(config.voices ?? {}).join(",") ===
        Object.keys(resource.voices ?? {}).join(",")
    )
  }
  return true
}

const collectRemoteUrls = (value: unknown, urls = new Set<string>()) => {
  if (typeof value === "string") {
    if (/^https?:\/\//.test(value)) urls.add(value)
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectRemoteUrls(item, urls))
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((item) => collectRemoteUrls(item, urls))
  }
  return [...urls]
}

export const isTtsModelDownloaded = async (
  options: SpeechOptions,
  language: string,
): Promise<boolean> => {
  if (options.engine === "device") return true
  const urls = collectRemoteUrls(getModelConfig(options, language))
  if (urls.length === 0) return true
  return urls.every((url) => {
    try {
      const path = getResourceCachePath(url)
      const uri = path.startsWith("file://") ? path : `file://${path}`
      return Paths.info(uri).exists
    } catch {
      return false
    }
  })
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

export const useTts = (
  options: SpeechOptions,
  language: string,
): ExecuTorchTtsModel => {
  const engine = options.engine
  const config = getModelConfig(options, language)
  const storedVoice = useVoicesStore((state) =>
    engine === "cloned" ?
      state.voices.find((voice) => voice.id === options.voice)
    : undefined,
  )
  const clonedVoice = useMemo(() => {
    if (!storedVoice) return undefined
    try {
      return deserializeVoice(storedVoice)
    } catch {
      return undefined
    }
  }, [storedVoice])
  const tts = useTextToSpeech(config as unknown as KokoroTtsModel<string>, {
    preventLoad: engine === "device",
  })
  const resource = tts.resource as unknown as TtsConfig | undefined
  const isReady = tts.isReady && configMatchesResource(config, resource)
  const hasVoice = engine !== "cloned" || clonedVoice !== undefined
  const rawSynthesize =
    isReady && hasVoice ?
      (tts.synthesize as unknown as RawSynthesize | undefined)
    : undefined
  const rawEncodeVoice =
    isReady && engine === "cloned" ?
      (tts as unknown as { encodeVoice?: RawEncodeVoice }).encodeVoice
    : undefined

  const supertonicLanguage =
    supertonicLanguages.find((l) => l.code === language)?.code ?? "en"
  const reverbLanguage =
    reverbLanguages.find((l) => l.code === language)?.code ?? "en"
  const clonedLanguage =
    reverbLanguages.find((l) => l.code === clonedVoice?.language)?.code ??
    reverbLanguage

  const synthesize =
    rawSynthesize && engine !== "device" ?
      (text: string, rate: number): AsyncGenerator<TtsChunk> => {
        const { speed, playbackRate } = splitRate(engine, rate)
        if (engine === "kokoro") {
          const voice = getKokoroVoice(options.voice, language)
          return withPlaybackRate(
            rawSynthesize(text, { voice: voice.identifier, speed }),
            playbackRate,
          )
        }
        if (engine === "reverb" || engine === "cloned") {
          const voice =
            engine === "cloned" ? clonedVoice : (
              getReverbVoice(options.voice, reverbLanguage).identifier
            )
          if (!voice) throw new Error(i18n.t("errors.noClonedVoiceSelected"))
          const voiceLanguage =
            engine === "cloned" ? clonedLanguage : reverbLanguage
          return withPlaybackRate(
            rawSynthesize(text, {
              voice,
              language: voiceLanguage as ReverbLanguage,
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
    : engine === "reverb" || engine === "cloned" ? REVERB_SAMPLE_RATE
    : KOKORO_SAMPLE_RATE

  const error =
    tts.error ??
    (engine === "cloned" && options.voice && !clonedVoice ?
      new Error(i18n.t("errors.clonedVoiceNotFound"))
    : undefined)

  return {
    error,
    isReady,
    downloadProgress: tts.downloadProgress / 100,
    sampleRate,
    synthesize,
    synthesizeStop: isReady ? tts.synthesizeStop : undefined,
    encodeVoice: rawEncodeVoice,
  }
}
