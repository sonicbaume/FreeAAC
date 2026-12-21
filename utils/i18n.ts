import { getLocales } from "expo-localization"
import { createInstance } from "i18next"
import { initReactI18next } from "react-i18next"
import deCloneScripts from "../locales/de/clone-scripts.json"
import de from "../locales/de/common.json"
import enCloneScripts from "../locales/en/clone-scripts.json"
import en from "../locales/en/common.json"
import esCloneScripts from "../locales/es/clone-scripts.json"
import es from "../locales/es/common.json"
import frCloneScripts from "../locales/fr/clone-scripts.json"
import fr from "../locales/fr/common.json"
import itCloneScripts from "../locales/it/clone-scripts.json"
import it from "../locales/it/common.json"
import ja from "../locales/ja/common.json"
import plCloneScripts from "../locales/pl/clone-scripts.json"
import pl from "../locales/pl/common.json"
import ptCloneScripts from "../locales/pt/clone-scripts.json"
import pt from "../locales/pt/common.json"

export const supportedLanguages = [
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "it", label: "Italiano" },
  { code: "ja", label: "日本語" },
  { code: "pl", label: "Polski" },
  { code: "pt", label: "Português" },
] as const

export type LanguageCode = (typeof supportedLanguages)[number]["code"]

export const fallbackLanguage: LanguageCode = "en"

export const getDeviceLanguage = (): string => {
  const locales = getLocales()
  for (const locale of locales) {
    const candidates = [locale.languageTag, locale.languageCode].filter(
      (candidate): candidate is string => Boolean(candidate),
    )
    for (const candidate of candidates) {
      const normalized = candidate.toLowerCase()
      const match = supportedLanguages.find(
        (language) =>
          normalized === language.code ||
          normalized.startsWith(`${language.code}-`) ||
          normalized.startsWith(`${language.code}_`),
      )
      if (match) return match.code
    }
  }
  return fallbackLanguage
}

const initialLanguage = getDeviceLanguage()

const i18n = createInstance()

void i18n.use(initReactI18next).init({
  resources: {
    de: {
      common: de,
      "clone-scripts": deCloneScripts,
    },
    en: {
      common: en,
      "clone-scripts": enCloneScripts,
    },
    es: {
      common: es,
      "clone-scripts": esCloneScripts,
    },
    fr: {
      common: fr,
      "clone-scripts": frCloneScripts,
    },
    it: {
      common: it,
      "clone-scripts": itCloneScripts,
    },
    ja: {
      common: ja,
    },
    pl: {
      common: pl,
      "clone-scripts": plCloneScripts,
    },
    pt: {
      common: pt,
      "clone-scripts": ptCloneScripts,
    },
  },
  lng: initialLanguage,
  fallbackLng: fallbackLanguage,
  initAsync: false,
  defaultNS: "common",
  ns: ["common", "clone-scripts"],
  interpolation: { escapeValue: false },
  returnNull: false,
})

export const applyLanguage = (language?: string) => {
  const nextLanguage = language ?? getDeviceLanguage()
  if (i18n.language !== nextLanguage) void i18n.changeLanguage(nextLanguage)
}

export default i18n
