import i18n from "./i18n"

export type VoiceCloneScript = {
  id: string
  language: string
  text: string
}

export const CUSTOM_SCRIPT_ID = "custom"
export const MAX_SCRIPT_CHARS = 500

const CLONE_SCRIPTS_NS = "clone-scripts"

const loadVoiceCloneScripts = (): VoiceCloneScript[] => {
  const scripts = i18n.t("scripts", {
    ns: CLONE_SCRIPTS_NS,
    returnObjects: true,
  })
  return Array.isArray(scripts) ? (scripts as VoiceCloneScript[]) : []
}

export const voiceCloneScripts: VoiceCloneScript[] = loadVoiceCloneScripts()

export const getVoiceCloneScripts = (language: string) =>
  loadVoiceCloneScripts().filter((script) => script.language === language)

export const getVoiceCloneScript = (id: string) =>
  loadVoiceCloneScripts().find((script) => script.id === id)

export const validateScriptText = (text: string): string | undefined => {
  const trimmed = text.trim()
  if (!trimmed) return i18n.t("cloneVoice.scriptEmpty")
  if (trimmed.length > MAX_SCRIPT_CHARS) {
    return i18n.t("cloneVoice.scriptTooLong")
  }
  return undefined
}
