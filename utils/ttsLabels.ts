import i18n from "./i18n"

export type KokoroLanguageKey = string

export interface TtsVoiceOption {
  identifier: string
  name: string
  language?: string
  kokoroLanguage?: KokoroLanguageKey
}

export interface TtsLanguageOption {
  code: string
  name: string
}

// Presentation metadata for known voices/languages. Voice and language
// availability itself comes from react-native-executorch on native; unknown
// entries fall back to these formatters.
export const kokoroVoiceMetadata: Record<
  string,
  { name: string; language: string }
> = {
  af_heart: { name: "🇺🇸 Heart", language: "en-US" },
  af_river: { name: "🇺🇸 River", language: "en-US" },
  af_sarah: { name: "🇺🇸 Sarah", language: "en-US" },
  am_adam: { name: "🇺🇸 Adam", language: "en-US" },
  am_michael: { name: "🇺🇸 Michael", language: "en-US" },
  am_santa: { name: "🇺🇸 Santa", language: "en-US" },
  bf_emma: { name: "🇬🇧 Emma", language: "en-GB" },
  bm_daniel: { name: "🇬🇧 Daniel", language: "en-GB" },
  ef_dora: { name: "🇪🇸 Dora", language: "es" },
  em_alex: { name: "🇪🇸 Alex", language: "es" },
  ff_siwis: { name: "🇫🇷 Siwis", language: "fr" },
  if_sara: { name: "🇮🇹 Sara", language: "it" },
  im_nicola: { name: "🇮🇹 Nicola", language: "it" },
  pf_dora: { name: "🇵🇹 Dora", language: "pt" },
  pm_santa: { name: "🇵🇹 Santa", language: "pt" },
  hf_alpha: { name: "🇮🇳 Alpha", language: "hi" },
  hm_omega: { name: "🇮🇳 Omega", language: "hi" },
  hm_psi: { name: "🇮🇳 Psi", language: "hi" },
  pm_mateusz: { name: "🇵🇱 Mateusz", language: "pl" },
  df_anna: { name: "🇩🇪 Anna", language: "de" },
  zf_xiaobei: { name: "🇨🇳 Xiaobei", language: "zh" },
  zf_xiaoxiao: { name: "🇨🇳 Xiaoxiao", language: "zh" },
  zf_xiaoyi: { name: "🇨🇳 Xiaoyi", language: "zh" },
  zm_yunjian: { name: "🇨🇳 Yunjian", language: "zh" },
  zm_yunxi: { name: "🇨🇳 Yunxi", language: "zh" },
  zm_yunxia: { name: "🇨🇳 Yunxia", language: "zh" },
  zm_yunyang: { name: "🇨🇳 Yunyang", language: "zh" },
}

export const kokoroLanguageLabels: Record<string, string> = {
  "en-US": "English (US)",
  "en-GB": "English (UK)",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  pt: "Portuguese",
  hi: "Hindi",
  pl: "Polish",
  de: "German",
  zh: "Chinese",
}

export const supertonicLanguageLabels: Record<string, string> = {
  ar: "Arabic",
  bg: "Bulgarian",
  cs: "Czech",
  da: "Danish",
  de: "German",
  el: "Greek",
  en: "English",
  es: "Spanish",
  et: "Estonian",
  fi: "Finnish",
  fr: "French",
  hi: "Hindi",
  hr: "Croatian",
  hu: "Hungarian",
  id: "Indonesian",
  it: "Italian",
  ja: "Japanese",
  ko: "Korean",
  lt: "Lithuanian",
  lv: "Latvian",
  nl: "Dutch",
  pl: "Polish",
  pt: "Portuguese",
  ro: "Romanian",
  ru: "Russian",
  sk: "Slovak",
  sl: "Slovenian",
  sv: "Swedish",
  tr: "Turkish",
  uk: "Ukrainian",
  vi: "Vietnamese",
  na: "Auto",
}

export const reverbVoiceMetadata: Record<
  string,
  { name: string; language: string }
> = {
  de_female_standard: { name: "🇩🇪 Female standard", language: "de" },
  de_male_standard: { name: "🇩🇪 Male standard", language: "de" },
  en_female_narrator: { name: "🇬🇧 Female narrator", language: "en" },
  en_female_whisper: { name: "🇬🇧 Female whisper", language: "en" },
  en_male_angry: { name: "🇬🇧 Male angry", language: "en" },
  en_male_narrator_1: { name: "🇬🇧 Male narrator 1", language: "en" },
  en_male_narrator_2: { name: "🇬🇧 Male narrator 2", language: "en" },
  es_male_standard_1: { name: "🇪🇸 Male standard 1", language: "es" },
  es_male_standard_2: { name: "🇪🇸 Male standard 2", language: "es" },
  fr_female_standard: { name: "🇫🇷 Female standard", language: "fr" },
  fr_male_standard: { name: "🇫🇷 Male standard", language: "fr" },
  it_male_expressive: { name: "🇮🇹 Male expressive", language: "it" },
  it_male_standard: { name: "🇮🇹 Male standard", language: "it" },
  pl_male_standard: { name: "🇵🇱 Male standard", language: "pl" },
  pt_female_standard: { name: "🇵🇹 Female standard", language: "pt" },
  pt_male_standard: { name: "🇵🇹 Male standard", language: "pt" },
}

export const reverbLanguageLabels: Record<string, string> = {
  de: "German",
  en: "English",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  pl: "Polish",
  pt: "Portuguese",
}

export const formatVoiceName = (identifier: string) =>
  identifier
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")

export const formatLanguageName = (code: string) => code.toUpperCase()

export const translateLanguageName = (code: string, fallback: string) =>
  i18n.t(`tts.languages.${code}`, { defaultValue: fallback })

export const translateVoiceName = (identifier: string, fallback: string) =>
  i18n.t(`tts.voices.${identifier}`, { defaultValue: fallback })

export const supertonicVoiceName = (identifier: string) => {
  const match = /^([FM])(\d+)$/i.exec(identifier)
  if (!match) return formatVoiceName(identifier)
  const gender =
    match[1].toUpperCase() === "F" ?
      i18n.t("tts.voiceGender.female")
    : i18n.t("tts.voiceGender.male")
  return `${gender} ${match[2]}`
}

const voicePreviewPhrases: Record<string, string> = {
  ar: "هذا هو صوتي",
  bg: "Това е звукът на гласа ми",
  cs: "Toto je zvuk mého hlasu",
  da: "Dette er lyden af min stemme",
  de: "Das ist der Klang meiner Stimme",
  el: "Αυτός είναι ο ήχος της φωνής μου",
  en: "This is the sound of my voice",
  es: "Este es el sonido de mi voz",
  et: "See on minu hääle heli",
  fi: "Tämä on ääneni sointi",
  fr: "C'est le son de ma voix",
  hi: "यह मेरी आवाज़ की ध्वनि है",
  hr: "Ovo je zvuk mog glasa",
  hu: "Ez a hangom hangzása",
  id: "Ini adalah bunyi suara saya",
  it: "Questo è il suono della mia voce",
  ja: "これが私の声の響きです",
  ko: "이것이 제 목소리의 울림입니다",
  lt: "Tai mano balso garsas",
  lv: "Šī ir manas balss skaņa",
  nl: "Dit is het geluid van mijn stem",
  pl: "To jest dźwięk mojego głosu",
  pt: "Este é o som da minha voz",
  ro: "Acesta este sunetul vocii mele",
  ru: "Это звук моего голоса",
  sk: "Toto je zvuk môjho hlasu",
  sl: "To je zvok mojega glasu",
  sv: "Det här är ljudet av min röst",
  tr: "Bu benim sesimin tonu",
  uk: "Це звук мого голосу",
  vi: "Đây là âm thanh giọng nói của tôi",
  zh: "这就是我的声音",
}

const ratePreviewPhrases: Record<string, string> = {
  ar: "هذه هي سرعة كلامي",
  bg: "Ето колко бързо говоря",
  cs: "Takhle rychle mluvím",
  da: "Sådan her hurtigt taler jeg",
  de: "So schnell spreche ich",
  el: "Έτσι γρήγορα μιλάω",
  en: "This is how fast I talk",
  es: "Así de rápido hablo",
  et: "Nii kiiresti ma räägin",
  fi: "Näin nopeasti puhun",
  fr: "C'est à cette vitesse que je parle",
  hi: "यह मेरे बोलने की गति है",
  hr: "Ovako brzo govorim",
  hu: "Ilyen gyorsan beszélek",
  id: "Ini adalah kecepatan bicara saya",
  it: "Parlo a questa velocità",
  ja: "この速さで話します",
  ko: "이 정도 속도로 말합니다",
  lt: "Taip greitai aš kalbu",
  lv: "Tik ātri es runāju",
  nl: "Zo snel praat ik",
  pl: "Tak szybko mówię",
  pt: "Falo a esta velocidade",
  ro: "Vorbesc atât de repede",
  ru: "Вот как быстро я говорю",
  sk: "Takto rýchlo hovorím",
  sl: "Tako hitro govorim",
  sv: "Så här snabbt pratar jag",
  tr: "Bu kadar hızlı konuşuyorum",
  uk: "Ось як швидко я говорю",
  vi: "Tôi nói nhanh như thế này",
  zh: "我说话的速度就是这样",
}

const lookupPhrase = (phrases: Record<string, string>, language?: string) => {
  if (!language) return phrases.en
  const code = language.toLowerCase().split(/[-_]/)[0]
  return phrases[code] ?? phrases.en
}

export const getVoicePreviewText = (language?: string) =>
  lookupPhrase(voicePreviewPhrases, language)

export const getRatePreviewText = (language?: string) =>
  lookupPhrase(ratePreviewPhrases, language)

export const pickKokoroLanguageKey = (
  voices: TtsVoiceOption[],
  language?: string,
): string => {
  if (!language) return voices[0]?.kokoroLanguage ?? "EN_US"
  const normalized = language.toLowerCase()
  const exact = voices.find(
    (voice) =>
      voice.language?.toLowerCase() === normalized ||
      voice.kokoroLanguage?.toLowerCase() === normalized,
  )
  if (exact?.kokoroLanguage) return exact.kokoroLanguage
  const base = normalized.split(/[-_]/)[0]
  if (base === "en") {
    const preferred =
      normalized.includes("gb") || normalized.includes("uk") ? "en-GB" : "en-US"
    const match = voices.find((voice) => voice.language === preferred)
    if (match?.kokoroLanguage) return match.kokoroLanguage
  }
  const baseMatch = voices.find(
    (voice) => voice.language?.toLowerCase() === base,
  )
  return baseMatch?.kokoroLanguage ?? voices[0]?.kokoroLanguage ?? "EN_US"
}

export const pickKokoroVoice = (
  voices: TtsVoiceOption[],
  identifier?: string,
  language?: string,
): TtsVoiceOption => {
  const languageKey =
    language === undefined ? undefined : pickKokoroLanguageKey(voices, language)
  const normalizedLanguage = language?.toLowerCase()
  const baseLanguage =
    normalizedLanguage &&
    !normalizedLanguage.includes("-") &&
    !normalizedLanguage.includes("_") ?
      normalizedLanguage
    : undefined
  if (identifier && baseLanguage) {
    const matchingVoice = voices.find(
      (voice) =>
        voice.identifier === identifier &&
        voice.language?.toLowerCase().split(/[-_]/)[0] === baseLanguage,
    )
    if (matchingVoice) return matchingVoice
  }
  const matchesLanguage = (voice: TtsVoiceOption) =>
    languageKey === undefined || voice.kokoroLanguage === languageKey
  return (
    voices.find(
      (voice) => voice.identifier === identifier && matchesLanguage(voice),
    ) ??
    voices.find(matchesLanguage) ??
    voices[0]
  )
}

export const pickSupertonicVoice = (
  voices: TtsVoiceOption[],
  identifier?: string,
): TtsVoiceOption =>
  voices.find((voice) => voice.identifier === identifier) ?? voices[0]

export const pickReverbVoice = (
  voices: TtsVoiceOption[],
  identifier?: string,
  language?: string,
): TtsVoiceOption => {
  const matchingVoice = voices.find(
    (voice) =>
      voice.identifier === identifier &&
      (language === undefined || voice.language === language),
  )
  if (matchingVoice) return matchingVoice
  const languageVoice = voices.find((voice) => voice.language === language)
  if (languageVoice) return languageVoice
  return (
    voices.find((voice) => voice.identifier === "en_male_narrator_1") ??
    voices.find((voice) => voice.language === "en") ??
    voices[0]
  )
}
