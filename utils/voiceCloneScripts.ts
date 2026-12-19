import i18n from "./i18n"

export type VoiceCloneScript = {
  id: string
  text: string
}

export const CUSTOM_SCRIPT_ID = "custom"
export const MAX_SCRIPT_CHARS = 500
export const voiceCloneScriptLanguages = [
  "de",
  "en",
  "es",
  "fr",
  "it",
  "pl",
  "pt",
] as const

const CLONE_SCRIPTS_NS = "clone-scripts"

const loadScriptTexts = (language: string): string[] => {
  if (!i18n.hasResourceBundle(language, CLONE_SCRIPTS_NS)) return []
  const scripts = i18n.t("scripts", {
    ns: CLONE_SCRIPTS_NS,
    lng: language,
    returnObjects: true,
  })
  return Array.isArray(scripts)
    ? scripts.filter((script): script is string => typeof script === "string")
    : []
}

export const getVoiceCloneScripts = (language: string): VoiceCloneScript[] =>
  loadScriptTexts(language).map((text, index) => ({
    id: `${language}-${index + 1}`,
    text,
  }))

export const voiceCloneScripts: VoiceCloneScript[] =
  voiceCloneScriptLanguages.flatMap((language) =>
    getVoiceCloneScripts(language),
  )

export const getVoiceCloneScript = (id: string) => {
  const [language] = id.split("-")
  return getVoiceCloneScripts(language).find((script) => script.id === id)
}

export const validateScriptText = (text: string): string | undefined => {
  const trimmed = text.trim()
  if (!trimmed) return i18n.t("cloneVoice.scriptEmpty")
  if (trimmed.length > MAX_SCRIPT_CHARS) {
    return i18n.t("cloneVoice.scriptTooLong")
  }
  return undefined
}
