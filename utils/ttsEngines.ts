import type { SpeechEngine } from "../stores/prefs"
import {
  kokoroLanguages,
  reverbLanguages,
  supertonicLanguages,
  type TtsLanguageOption,
} from "./ttsModels"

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
