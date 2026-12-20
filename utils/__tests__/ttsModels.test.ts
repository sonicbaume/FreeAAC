import i18n from "../i18n"
import {
  engineSupportsLanguage,
  getAvailableEngines,
  getEngineLanguages,
  getModelVoices,
  getKokoroLanguageKey,
  getKokoroVoice,
  getRatePreviewText,
  getReverbVoice,
  getSupertonicVoice,
  getVoicePreviewText,
  kokoroLanguages,
  kokoroVoices,
  reverbLanguages,
  reverbVoices,
} from "../ttsModels"

jest.mock("react-native-executorch", () => ({
  REVERB_DEFAULT_VOICE_NAMES: [
    "de_female_standard",
    "en_female_narrator",
    "en_male_narrator_1",
    "pl_male_standard",
  ],
  REVERB_LANGUAGES: ["de", "en", "pl"],
  SUPERTONIC_DEFAULT_VOICE_NAMES: ["F1", "M3"],
  speech: { SUPERTONIC_SUPPORTED_LANGUAGES: ["en", "de"] },
  models: {
    textToSpeech: {
      KOKORO: {
        EN_US: {
          DEFAULT: {
            phonemizer: { lang: "en-us" },
            voices: { af_heart: "a", af_river: "b" },
          },
        },
        EN_GB: {
          DEFAULT: {
            phonemizer: { lang: "en-gb" },
            voices: { bf_emma: "c" },
          },
        },
        ES: {
          DEFAULT: {
            phonemizer: { lang: "es" },
            voices: { ef_dora: "d" },
          },
        },
      },
    },
  },
}))

describe("TTS voice and language selection helpers", () => {
  it("resolves Kokoro language keys from codes and tags", () => {
    expect(getKokoroLanguageKey("en-US")).toBe("EN_US")
    expect(getKokoroLanguageKey("en-GB")).toBe("EN_GB")
    expect(getKokoroLanguageKey("en-gb")).toBe("EN_GB")
    expect(getKokoroLanguageKey("en")).toBe("EN_US")
    expect(getKokoroLanguageKey("es")).toBe("ES")
    expect(getKokoroLanguageKey(undefined)).toBe("EN_US")
  })

  it("selects Kokoro voices by id and language with fallbacks", () => {
    expect(getKokoroVoice("bf_emma").identifier).toBe("bf_emma")
    expect(getKokoroVoice("missing").identifier).toBe("af_heart")
    expect(getKokoroVoice("af_heart", "en-GB").identifier).toBe("bf_emma")
    expect(getKokoroVoice("bf_emma", "en").identifier).toBe("bf_emma")
    expect(getKokoroVoice(undefined, "es").identifier).toBe("ef_dora")
  })

  it("has unique Kokoro voices and valid language references", () => {
    const ids = kokoroVoices.map((voice) => voice.identifier)
    expect(new Set(ids).size).toBe(ids.length)
    const languageCodes = new Set(
      kokoroLanguages.map((language) => language.code),
    )
    for (const voice of kokoroVoices) {
      expect(voice.language).toBeDefined()
      expect(languageCodes.has(voice.language as string)).toBe(true)
    }
  })

  it("selects Reverb voices by id and language with fallbacks", () => {
    expect(getReverbVoice("de_female_standard", "de").identifier).toBe(
      "de_female_standard",
    )
    expect(getReverbVoice("de_female_standard", "en").identifier).toBe(
      "en_female_narrator",
    )
    expect(getReverbVoice("missing", "pl").identifier).toBe("pl_male_standard")
    expect(getReverbVoice().identifier).toBe("en_male_narrator_1")
  })

  it("has unique Reverb voices and valid language references", () => {
    const ids = reverbVoices.map((voice) => voice.identifier)
    expect(new Set(ids).size).toBe(ids.length)
    const languageCodes = new Set(
      reverbLanguages.map((language) => language.code),
    )
    for (const voice of reverbVoices) {
      expect(languageCodes.has(voice.language as string)).toBe(true)
    }
  })

  it("selects Supertonic voices with a fallback", () => {
    expect(getSupertonicVoice("M3").identifier).toBe("M3")
    expect(getSupertonicVoice("missing").identifier).toBe("F1")
  })

  it("derives TTS engine languages from the ExecuTorch registry", () => {
    expect(getEngineLanguages("kokoro")?.map(({ code }) => code)).toEqual([
      "en-US",
      "en-GB",
      "es",
    ])
    expect(getEngineLanguages("supertonic")?.map(({ code }) => code)).toEqual([
      "en",
      "de",
    ])
    expect(getEngineLanguages("reverb")?.map(({ code }) => code)).toEqual([
      "de",
      "en",
      "pl",
    ])
    expect(getEngineLanguages("cloned")?.map(({ code }) => code)).toEqual([
      "de",
      "en",
      "pl",
    ])
    expect(getEngineLanguages("device")).toBeUndefined()
  })

  it("filters engines by language and always keeps system TTS", () => {
    const engines = [
      "device",
      "supertonic",
      "kokoro",
      "reverb",
      "cloned",
    ] as const
    expect(getAvailableEngines(engines, "de")).toEqual([
      "device",
      "supertonic",
      "reverb",
      "cloned",
    ])
    expect(getAvailableEngines(engines, "es")).toEqual(["device", "kokoro"])
    expect(getAvailableEngines(engines, "en-GB")).toEqual([
      "device",
      "supertonic",
      "kokoro",
      "reverb",
      "cloned",
    ])
    expect(getAvailableEngines(engines, "ja")).toEqual(["device"])
    expect(getAvailableEngines(engines, undefined)).toEqual([...engines])
  })

  it("checks whether an engine supports a language", () => {
    expect(engineSupportsLanguage("device", "ja")).toBe(true)
    expect(engineSupportsLanguage("kokoro", "es-MX")).toBe(true)
    expect(engineSupportsLanguage("reverb", "es")).toBe(false)
    expect(engineSupportsLanguage("cloned", "pl")).toBe(true)
  })

  it("translates model voice names using the current language", async () => {
    await i18n.changeLanguage("de")
    expect(getModelVoices("supertonic")[0]?.name).toBe("Weiblich 1")
    await i18n.changeLanguage("en")
    expect(getModelVoices("supertonic")[0]?.name).toBe("Female 1")
  })

  it("returns translated preview phrases with English fallback", () => {
    expect(getVoicePreviewText("en")).toBe("This is the sound of my voice")
    expect(getVoicePreviewText("fr")).toBe("C'est le son de ma voix")
    expect(getVoicePreviewText("unknown")).toBe("This is the sound of my voice")
    expect(getRatePreviewText("de")).toBe("So schnell spreche ich")
    expect(getRatePreviewText("en-GB")).toBe("This is how fast I talk")
    expect(getRatePreviewText()).toBe("This is how fast I talk")
  })
})
