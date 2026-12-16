export type KokoroLanguageKey =
  | "EN_US"
  | "EN_GB"
  | "ES"
  | "FR"
  | "IT"
  | "PT"
  | "HI"
  | "PL"
  | "DE"
  | "ZH"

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

export const kokoroVoices: TtsVoiceOption[] = [
  {
    identifier: "af_heart",
    name: "🇺🇸 Heart",
    language: "en-US",
    kokoroLanguage: "EN_US",
  },
  {
    identifier: "af_river",
    name: "🇺🇸 River",
    language: "en-US",
    kokoroLanguage: "EN_US",
  },
  {
    identifier: "af_sarah",
    name: "🇺🇸 Sarah",
    language: "en-US",
    kokoroLanguage: "EN_US",
  },
  {
    identifier: "am_adam",
    name: "🇺🇸 Adam",
    language: "en-US",
    kokoroLanguage: "EN_US",
  },
  {
    identifier: "am_michael",
    name: "🇺🇸 Michael",
    language: "en-US",
    kokoroLanguage: "EN_US",
  },
  {
    identifier: "am_santa",
    name: "🇺🇸 Santa",
    language: "en-US",
    kokoroLanguage: "EN_US",
  },
  {
    identifier: "bf_emma",
    name: "🇬🇧 Emma",
    language: "en-GB",
    kokoroLanguage: "EN_GB",
  },
  {
    identifier: "bm_daniel",
    name: "🇬🇧 Daniel",
    language: "en-GB",
    kokoroLanguage: "EN_GB",
  },
  {
    identifier: "ef_dora",
    name: "🇪🇸 Dora",
    language: "es",
    kokoroLanguage: "ES",
  },
  {
    identifier: "em_alex",
    name: "🇪🇸 Alex",
    language: "es",
    kokoroLanguage: "ES",
  },
  {
    identifier: "ff_siwis",
    name: "🇫🇷 Siwis",
    language: "fr",
    kokoroLanguage: "FR",
  },
  {
    identifier: "if_sara",
    name: "🇮🇹 Sara",
    language: "it",
    kokoroLanguage: "IT",
  },
  {
    identifier: "im_nicola",
    name: "🇮🇹 Nicola",
    language: "it",
    kokoroLanguage: "IT",
  },
  {
    identifier: "pf_dora",
    name: "🇵🇹 Dora",
    language: "pt",
    kokoroLanguage: "PT",
  },
  {
    identifier: "pm_santa",
    name: "🇵🇹 Santa",
    language: "pt",
    kokoroLanguage: "PT",
  },
  {
    identifier: "hf_alpha",
    name: "🇮🇳 Alpha",
    language: "hi",
    kokoroLanguage: "HI",
  },
  {
    identifier: "hm_omega",
    name: "🇮🇳 Omega",
    language: "hi",
    kokoroLanguage: "HI",
  },
  {
    identifier: "hm_psi",
    name: "🇮🇳 Psi",
    language: "hi",
    kokoroLanguage: "HI",
  },
  {
    identifier: "pm_mateusz",
    name: "🇵🇱 Mateusz",
    language: "pl",
    kokoroLanguage: "PL",
  },
  {
    identifier: "df_anna",
    name: "🇩🇪 Anna",
    language: "de",
    kokoroLanguage: "DE",
  },
  {
    identifier: "zf_xiaobei",
    name: "🇨🇳 Xiaobei",
    language: "zh",
    kokoroLanguage: "ZH",
  },
  {
    identifier: "zf_xiaoxiao",
    name: "🇨🇳 Xiaoxiao",
    language: "zh",
    kokoroLanguage: "ZH",
  },
  {
    identifier: "zf_xiaoyi",
    name: "🇨🇳 Xiaoyi",
    language: "zh",
    kokoroLanguage: "ZH",
  },
  {
    identifier: "zm_yunjian",
    name: "🇨🇳 Yunjian",
    language: "zh",
    kokoroLanguage: "ZH",
  },
  {
    identifier: "zm_yunxi",
    name: "🇨🇳 Yunxi",
    language: "zh",
    kokoroLanguage: "ZH",
  },
  {
    identifier: "zm_yunxia",
    name: "🇨🇳 Yunxia",
    language: "zh",
    kokoroLanguage: "ZH",
  },
  {
    identifier: "zm_yunyang",
    name: "🇨🇳 Yunyang",
    language: "zh",
    kokoroLanguage: "ZH",
  },
]

export const kokoroLanguages: TtsLanguageOption[] = [
  { code: "en-US", name: "English (US)" },
  { code: "en-GB", name: "English (UK)" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "it", name: "Italian" },
  { code: "pt", name: "Portuguese" },
  { code: "hi", name: "Hindi" },
  { code: "pl", name: "Polish" },
  { code: "de", name: "German" },
  { code: "zh", name: "Chinese" },
]

export const supertonicVoices: TtsVoiceOption[] = [
  { identifier: "F1", name: "Female 1" },
  { identifier: "F2", name: "Female 2" },
  { identifier: "F3", name: "Female 3" },
  { identifier: "F4", name: "Female 4" },
  { identifier: "F5", name: "Female 5" },
  { identifier: "M1", name: "Male 1" },
  { identifier: "M2", name: "Male 2" },
  { identifier: "M3", name: "Male 3" },
  { identifier: "M4", name: "Male 4" },
  { identifier: "M5", name: "Male 5" },
]

export const supertonicLanguages: TtsLanguageOption[] = [
  { code: "ar", name: "Arabic" },
  { code: "bg", name: "Bulgarian" },
  { code: "cs", name: "Czech" },
  { code: "da", name: "Danish" },
  { code: "de", name: "German" },
  { code: "el", name: "Greek" },
  { code: "en", name: "English" },
  { code: "es", name: "Spanish" },
  { code: "et", name: "Estonian" },
  { code: "fi", name: "Finnish" },
  { code: "fr", name: "French" },
  { code: "hi", name: "Hindi" },
  { code: "hr", name: "Croatian" },
  { code: "hu", name: "Hungarian" },
  { code: "id", name: "Indonesian" },
  { code: "it", name: "Italian" },
  { code: "ja", name: "Japanese" },
  { code: "ko", name: "Korean" },
  { code: "lt", name: "Lithuanian" },
  { code: "lv", name: "Latvian" },
  { code: "nl", name: "Dutch" },
  { code: "pl", name: "Polish" },
  { code: "pt", name: "Portuguese" },
  { code: "ro", name: "Romanian" },
  { code: "ru", name: "Russian" },
  { code: "sk", name: "Slovak" },
  { code: "sl", name: "Slovenian" },
  { code: "sv", name: "Swedish" },
  { code: "tr", name: "Turkish" },
  { code: "uk", name: "Ukrainian" },
  { code: "vi", name: "Vietnamese" },
  { code: "na", name: "Auto" },
]

export const reverbVoices: TtsVoiceOption[] = [
  {
    identifier: "de_female_standard",
    name: "🇩🇪 Female standard",
    language: "de",
  },
  {
    identifier: "de_male_standard",
    name: "🇩🇪 Male standard",
    language: "de",
  },
  {
    identifier: "en_female_narrator",
    name: "🇬🇧 Female narrator",
    language: "en",
  },
  {
    identifier: "en_female_whisper",
    name: "🇬🇧 Female whisper",
    language: "en",
  },
  {
    identifier: "en_male_angry",
    name: "🇬🇧 Male angry",
    language: "en",
  },
  {
    identifier: "en_male_narrator_1",
    name: "🇬🇧 Male narrator 1",
    language: "en",
  },
  {
    identifier: "en_male_narrator_2",
    name: "🇬🇧 Male narrator 2",
    language: "en",
  },
  {
    identifier: "es_male_standard_1",
    name: "🇪🇸 Male standard 1",
    language: "es",
  },
  {
    identifier: "es_male_standard_2",
    name: "🇪🇸 Male standard 2",
    language: "es",
  },
  {
    identifier: "fr_female_standard",
    name: "🇫🇷 Female standard",
    language: "fr",
  },
  {
    identifier: "fr_male_standard",
    name: "🇫🇷 Male standard",
    language: "fr",
  },
  {
    identifier: "it_male_expressive",
    name: "🇮🇹 Male expressive",
    language: "it",
  },
  {
    identifier: "it_male_standard",
    name: "🇮🇹 Male standard",
    language: "it",
  },
  {
    identifier: "pl_male_standard",
    name: "🇵🇱 Male standard",
    language: "pl",
  },
  {
    identifier: "pt_female_standard",
    name: "🇵🇹 Female standard",
    language: "pt",
  },
  {
    identifier: "pt_male_standard",
    name: "🇵🇹 Male standard",
    language: "pt",
  },
]

export const reverbLanguages: TtsLanguageOption[] = [
  { code: "de", name: "German" },
  { code: "en", name: "English" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "it", name: "Italian" },
  { code: "pl", name: "Polish" },
  { code: "pt", name: "Portuguese" },
]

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

export const defaultKokoroVoice = kokoroVoices[0]
export const defaultSupertonicVoice = supertonicVoices[0]
export const defaultReverbVoice = reverbVoices.find(
  (voice) => voice.identifier === "en_male_narrator_1",
) as TtsVoiceOption

export const getKokoroLanguageKey = (language?: string): KokoroLanguageKey => {
  if (!language) return "EN_US"
  const normalized = language.toLowerCase()
  const exact = kokoroVoices.find(
    (voice) =>
      voice.language?.toLowerCase() === normalized ||
      voice.kokoroLanguage?.toLowerCase() === normalized,
  )
  if (exact?.kokoroLanguage) return exact.kokoroLanguage
  const base = normalized.split(/[-_]/)[0]
  if (base === "en") {
    return normalized.includes("gb") || normalized.includes("uk") ?
        "EN_GB"
      : "EN_US"
  }
  const baseMatch = kokoroVoices.find(
    (voice) =>
      voice.language?.toLowerCase() === base ||
      voice.kokoroLanguage?.toLowerCase() === base,
  )
  return baseMatch?.kokoroLanguage ?? "EN_US"
}

export const getKokoroVoice = (identifier?: string, language?: string) => {
  const languageKey =
    language === undefined ? undefined : getKokoroLanguageKey(language)
  const matchesLanguage = (voice: TtsVoiceOption) =>
    languageKey === undefined || voice.kokoroLanguage === languageKey
  return (
    kokoroVoices.find(
      (voice) => voice.identifier === identifier && matchesLanguage(voice),
    ) ??
    kokoroVoices.find(matchesLanguage) ??
    defaultKokoroVoice
  )
}

export const getSupertonicVoice = (identifier?: string) =>
  supertonicVoices.find((voice) => voice.identifier === identifier) ??
  defaultSupertonicVoice

export const getReverbVoice = (identifier?: string, language?: string) => {
  const matchingVoice = reverbVoices.find(
    (voice) =>
      voice.identifier === identifier &&
      (language === undefined || voice.language === language),
  )
  if (matchingVoice) return matchingVoice
  const languageVoice = reverbVoices.find(
    (voice) => voice.language === language,
  )
  return languageVoice ?? defaultReverbVoice
}
