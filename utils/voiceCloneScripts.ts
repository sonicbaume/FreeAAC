import en from "../locales/en/common.json"
import i18n from "./i18n"

export type VoiceCloneScript = {
  id: string
  language: string
  text: string
}

export const CUSTOM_SCRIPT_ID = "custom"
export const MAX_SCRIPT_CHARS = 500

export const voiceCloneScripts: VoiceCloneScript[] = en.voiceCloneScripts

export const getVoiceCloneScripts = (language: string) =>
  voiceCloneScripts.filter((script) => script.language === language)

export const getVoiceCloneScript = (id: string) =>
  voiceCloneScripts.find((script) => script.id === id)

export const validateScriptText = (text: string): string | undefined => {
  const trimmed = text.trim()
  if (!trimmed) return i18n.t("cloneVoice.scriptEmpty")
  if (trimmed.length > MAX_SCRIPT_CHARS) {
    return i18n.t("cloneVoice.scriptTooLong")
  }
  return undefined
}
