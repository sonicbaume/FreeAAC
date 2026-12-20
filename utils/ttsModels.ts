import {
  REVERB_DEFAULT_VOICE_NAMES,
  REVERB_LANGUAGES,
  SUPERTONIC_DEFAULT_VOICE_NAMES,
  models,
  speech,
} from "react-native-executorch"
import type { SpeechEngine } from "../stores/prefs"
import {
  formatLanguageName,
  formatVoiceName,
  kokoroLanguageLabels,
  kokoroVoiceMetadata,
  pickKokoroLanguageKey,
  pickKokoroVoice,
  pickReverbVoice,
  pickSupertonicVoice,
  reverbLanguageLabels,
  reverbVoiceMetadata,
  supertonicLanguageLabels,
  supertonicVoiceName,
  translateLanguageName,
  translateVoiceName,
  type TtsLanguageOption,
  type TtsVoiceOption,
} from "./ttsLabels"

export type {
  KokoroLanguageKey,
  TtsLanguageOption,
  TtsVoiceOption,
} from "./ttsLabels"
export { getRatePreviewText, getVoicePreviewText } from "./ttsLabels"

type KokoroModelGroup = {
  DEFAULT: {
    phonemizer: { lang: string }
    voices: Record<string, string>
  }
}

const kokoroGroups = models.textToSpeech.KOKORO as unknown as Record<
  string,
  KokoroModelGroup
>

const normalizeKokoroLanguageCode = (lang: string) => {
  const lower = lang.toLowerCase()
  if (lower === "en-us") return "en-US"
  if (lower === "en-gb") return "en-GB"
  return lower
}

const kokoroLanguageEntries = Object.entries(kokoroGroups).map(
  ([key, group]) => ({
    key,
    code: normalizeKokoroLanguageCode(group.DEFAULT.phonemizer.lang),
    voices: Object.keys(group.DEFAULT.voices),
  }),
)

export const kokoroLanguages: TtsLanguageOption[] = kokoroLanguageEntries.map(
  ({ code }) => ({
    code,
    name: translateLanguageName(
      code,
      kokoroLanguageLabels[code] ?? formatLanguageName(code),
    ),
  }),
)

export const kokoroVoices: TtsVoiceOption[] = kokoroLanguageEntries.flatMap(
  ({ key, code, voices }) =>
    voices.map((identifier) => ({
      identifier,
      name:
        kokoroVoiceMetadata[identifier]?.name ?? formatVoiceName(identifier),
      language: code,
      kokoroLanguage: key,
    })),
)

export const supertonicVoices: TtsVoiceOption[] =
  SUPERTONIC_DEFAULT_VOICE_NAMES.map((identifier) => ({
    identifier,
    name: supertonicVoiceName(identifier),
  }))

export const supertonicLanguages: TtsLanguageOption[] =
  speech.SUPERTONIC_SUPPORTED_LANGUAGES.map((code) => ({
    code,
    name: translateLanguageName(
      code,
      supertonicLanguageLabels[code] ?? formatLanguageName(code),
    ),
  }))

const reverbLanguageCodes = REVERB_LANGUAGES as readonly string[]

export const reverbVoices: TtsVoiceOption[] = REVERB_DEFAULT_VOICE_NAMES.map(
  (identifier) => ({
    identifier,
    name: translateVoiceName(
      identifier,
      reverbVoiceMetadata[identifier]?.name ?? formatVoiceName(identifier),
    ),
    language:
      reverbLanguageCodes.find((code) => identifier.startsWith(`${code}_`)) ??
      reverbVoiceMetadata[identifier]?.language,
  }),
)

export const reverbLanguages: TtsLanguageOption[] = REVERB_LANGUAGES.map(
  (code) => ({
    code,
    name: translateLanguageName(
      code,
      reverbLanguageLabels[code] ?? formatLanguageName(code),
    ),
  }),
)

export const defaultKokoroVoice = kokoroVoices[0]
export const defaultSupertonicVoice = supertonicVoices[0]
export const defaultReverbVoice = pickReverbVoice(reverbVoices)

export const getKokoroLanguageKey = (language?: string) =>
  pickKokoroLanguageKey(kokoroVoices, language)

export const getKokoroVoice = (identifier?: string, language?: string) =>
  pickKokoroVoice(kokoroVoices, identifier, language)

export const getSupertonicVoice = (identifier?: string) =>
  pickSupertonicVoice(supertonicVoices, identifier)

export const getReverbVoice = (identifier?: string, language?: string) =>
  pickReverbVoice(reverbVoices, identifier, language)

export const getModelVoices = (engine: SpeechEngine): TtsVoiceOption[] => {
  switch (engine) {
    case "kokoro":
      return kokoroVoices
    case "supertonic":
      return supertonicVoices.map((voice) => ({
        ...voice,
        name: supertonicVoiceName(voice.identifier),
      }))
    case "reverb":
      return reverbVoices.map((voice) => ({
        ...voice,
        name: translateVoiceName(
          voice.identifier,
          reverbVoiceMetadata[voice.identifier]?.name ??
            formatVoiceName(voice.identifier),
        ),
      }))
    default:
      return []
  }
}

export const normalizeLanguageCode = (code: string) =>
  code.toLowerCase().split(/[-_]/)[0]

export const getEngineLanguages = (
  engine: SpeechEngine,
): TtsLanguageOption[] | undefined => {
  switch (engine) {
    case "kokoro":
      return kokoroLanguages
    case "supertonic":
      return supertonicLanguages
    case "reverb":
    case "cloned":
      return reverbLanguages
    case "device":
      return undefined
  }
}

export const engineSupportsLanguage = (
  engine: SpeechEngine,
  language?: string,
) => {
  if (engine === "device") return true
  if (!language) return true
  const languages = getEngineLanguages(engine)
  if (!languages) return true
  const base = normalizeLanguageCode(language)
  return languages.some(({ code }) => normalizeLanguageCode(code) === base)
}

export const getAvailableEngines = (
  engines: readonly SpeechEngine[],
  language?: string,
) => engines.filter((engine) => engineSupportsLanguage(engine, language))
