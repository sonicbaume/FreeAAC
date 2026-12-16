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
import { SpeechOptions } from "../stores/prefs"
import {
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

const getModelConfig = (options: SpeechOptions) => {
  switch (options.engine) {
    case "kokoro": {
      const voice = getKokoroVoice(options.voice)
      return kokoroModels[voice.kokoroLanguage ?? "EN_US"]
    }
    case "reverb":
      return reverbModel
    case "supertonic":
    default:
      return supertonicModel
  }
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

export const useTts = (options: SpeechOptions): ExecuTorchTtsModel => {
  const engine = options.engine
  const config = getModelConfig(options)
  const tts = useTextToSpeech(config as unknown as KokoroTtsModel<string>, {
    preventLoad: engine === "device",
  })
  const rawSynthesize = tts.synthesize as unknown as RawSynthesize | undefined

  const supertonicLanguage =
    supertonicLanguages.find((l) => l.code === options.language)?.code ?? "en"
  const reverbLanguage =
    reverbLanguages.find((l) => l.code === options.language)?.code ?? "en"

  const synthesize =
    rawSynthesize && engine !== "device" ?
      (text: string, speed: number): AsyncGenerator<TtsChunk> => {
        if (engine === "kokoro") {
          const voice = getKokoroVoice(options.voice)
          return rawSynthesize(text, {
            voice: voice.identifier,
            speed: clamp(speed, 0.1, 3),
          })
        }
        if (engine === "reverb") {
          const voice = getReverbVoice(options.voice, reverbLanguage)
          return rawSynthesize(text, {
            voice: voice.identifier,
            language: reverbLanguage as ReverbLanguage,
            speed: clamp(speed, 0.5, 2),
          })
        }
        const voice = getSupertonicVoice(options.voice)
        return rawSynthesize(text, {
          voiceStyle: voice.identifier,
          speed: clamp(speed, 0.8, 1.2),
          lang: supertonicLanguage as SupertonicLanguage,
        })
      }
    : undefined

  const sampleRate =
    engine === "supertonic" ? SUPERTONIC_SAMPLE_RATE
    : engine === "reverb" ? REVERB_SAMPLE_RATE
    : KOKORO_SAMPLE_RATE

  return {
    error: tts.error,
    isReady: tts.isReady,
    downloadProgress: tts.downloadProgress / 100,
    sampleRate,
    synthesize,
    synthesizeStop: tts.synthesizeStop,
  }
}
