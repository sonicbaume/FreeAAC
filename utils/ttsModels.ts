import {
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

const kokoroLanguageKeyFromCode = (code: string) => {
  const lower = code.toLowerCase()
  if (lower === "en-us") return "EN_US"
  if (lower === "en-gb") return "EN_GB"
  return lower.toUpperCase()
}

export const kokoroVoices: TtsVoiceOption[] = Object.entries(
  kokoroVoiceMetadata,
).map(([identifier, { name, language }]) => ({
  identifier,
  name: translateVoiceName(identifier, name),
  language,
  kokoroLanguage: kokoroLanguageKeyFromCode(language),
}))

export const kokoroLanguages: TtsLanguageOption[] = Object.entries(
  kokoroLanguageLabels,
).map(([code, name]) => ({
  code,
  name: translateLanguageName(code, name),
}))

export const supertonicVoices: TtsVoiceOption[] = [
  "F1",
  "F2",
  "F3",
  "F4",
  "F5",
  "M1",
  "M2",
  "M3",
  "M4",
  "M5",
].map((identifier) => ({ identifier, name: supertonicVoiceName(identifier) }))

export const supertonicLanguages: TtsLanguageOption[] = Object.entries(
  supertonicLanguageLabels,
).map(([code, name]) => ({
  code,
  name: translateLanguageName(code, name),
}))

export const reverbVoices: TtsVoiceOption[] = Object.entries(
  reverbVoiceMetadata,
).map(([identifier, { name, language }]) => ({
  identifier,
  name: translateVoiceName(identifier, name),
  language,
}))

export const reverbLanguages: TtsLanguageOption[] = Object.entries(
  reverbLanguageLabels,
).map(([code, name]) => ({
  code,
  name: translateLanguageName(code, name),
}))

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
