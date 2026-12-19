import {
  deserializeVoice,
  isStoredVoice,
  isValidVoiceFrames,
  normalizeAudio,
  serializeVoice,
  type EncodedVoice,
  type StoredVoice,
} from "../voice"
import {
  getVoiceCloneScript,
  getVoiceCloneScripts,
  MAX_SCRIPT_CHARS,
  validateScriptText,
  voiceCloneScriptLanguages,
  voiceCloneScripts,
} from "../voiceCloneScripts"

const validEncodedVoice: EncodedVoice = {
  codes: BigInt64Array.from({ length: 8 * 100 }, (_, index) => BigInt(index)),
  transcript: "Hello world",
  language: "en",
  speechFrames: 90,
}

const validStoredVoice: StoredVoice = {
  id: "voice-1",
  name: "My voice",
  language: "en",
  transcript: "Hello world",
  codes: Array.from({ length: 8 * 100 }, (_, index) => index),
  speechFrames: 90,
  createdAt: 1234567890,
}

describe("serializeVoice / deserializeVoice", () => {
  it("round-trips a Reverb voice through JSON-safe numbers", () => {
    const stored = serializeVoice(validEncodedVoice, {
      id: "voice-1",
      name: "  My voice  ",
      createdAt: 1234567890,
    })
    expect(stored.name).toBe("My voice")
    expect(stored.codes).toHaveLength(800)
    expect(stored.codes[0]).toBe(0)
    expect(stored.codes[799]).toBe(799)
    expect(JSON.parse(JSON.stringify(stored))).toEqual(stored)

    const restored = deserializeVoice(stored)
    expect(restored.codes).toBeInstanceOf(BigInt64Array)
    expect(Array.from(restored.codes)).toEqual(
      Array.from(validEncodedVoice.codes),
    )
    expect(restored.transcript).toBe("Hello world")
    expect(restored.language).toBe("en")
    expect(restored.speechFrames).toBe(90)
  })

  it("defaults an empty name to My voice and omits missing speechFrames", () => {
    const stored = serializeVoice(
      { ...validEncodedVoice, speechFrames: undefined },
      { id: "v", name: "   ", createdAt: 1 },
    )
    expect(stored.name).toBe("My voice")
    expect(stored.speechFrames).toBeUndefined()
    expect(deserializeVoice(stored).speechFrames).toBeUndefined()
  })

  it("rejects malformed encoded voices", () => {
    expect(() =>
      serializeVoice(
        { ...validEncodedVoice, codes: BigInt64Array.from([1n, 2n, 3n]) },
        { id: "v", name: "Voice", createdAt: 1 },
      ),
    ).toThrow()
    expect(() =>
      serializeVoice(
        { ...validEncodedVoice, codes: BigInt64Array.from([-1n]) },
        { id: "v", name: "Voice", createdAt: 1 },
      ),
    ).toThrow()
    expect(() =>
      serializeVoice(
        { ...validEncodedVoice, transcript: "   " },
        { id: "v", name: "Voice", createdAt: 1 },
      ),
    ).toThrow()
  })
})

describe("isStoredVoice", () => {
  it("accepts a valid stored voice", () => {
    expect(isStoredVoice(validStoredVoice)).toBe(true)
  })

  it.each([
    ["null", null],
    ["missing id", { ...validStoredVoice, id: "" }],
    ["missing transcript", { ...validStoredVoice, transcript: " " }],
    ["missing language", { ...validStoredVoice, language: "" }],
    ["non-array codes", { ...validStoredVoice, codes: "nope" }],
    ["empty codes", { ...validStoredVoice, codes: [] }],
    ["codes not a multiple of 8", { ...validStoredVoice, codes: [1, 2, 3] }],
    ["non-integer code", { ...validStoredVoice, codes: [1.5] }],
    ["negative code", { ...validStoredVoice, codes: [-1] }],
    [
      "speechFrames greater than frames",
      { ...validStoredVoice, speechFrames: 101 },
    ],
    ["invalid createdAt", { ...validStoredVoice, createdAt: NaN }],
  ])("rejects %s", (_name, value) => {
    expect(isStoredVoice(value)).toBe(false)
  })

  it("rejects deserializing malformed stored voices", () => {
    expect(() =>
      deserializeVoice({ ...validStoredVoice, codes: [1, 2, 3] }),
    ).toThrow()
  })
})

describe("voice frame helpers", () => {
  it("validates 1-20 second frame counts", () => {
    expect(isValidVoiceFrames(25)).toBe(true)
    expect(isValidVoiceFrames(500)).toBe(true)
    expect(isValidVoiceFrames(24)).toBe(false)
    expect(isValidVoiceFrames(501)).toBe(false)
    expect(isValidVoiceFrames(25.5)).toBe(false)
  })
})

describe("normalizeAudio", () => {
  it("scales audio so the peak reaches the target", () => {
    const input = new Float32Array([0.1, -0.2, 0.4])
    const out = normalizeAudio(input)
    expect(Math.max(...Array.from(out, Math.abs))).toBeCloseTo(0.95)
    expect(out[0]).toBeCloseTo(0.1 * (0.95 / 0.4))
    expect(out[1]).toBeCloseTo(-0.2 * (0.95 / 0.4))
  })

  it("leaves silent or empty audio unchanged", () => {
    const empty = new Float32Array([])
    expect(normalizeAudio(empty)).toBe(empty)
    const silent = new Float32Array([0, 0, 0])
    expect(normalizeAudio(silent)).toBe(silent)
  })

  it("reduces gain if the peak exceeds the target", () => {
    const input = new Float32Array([1, -0.5])
    const out = normalizeAudio(input, 0.8)
    expect(out[0]).toBeCloseTo(0.8)
    expect(out[1]).toBeCloseTo(-0.4)
  })
})

describe("voiceCloneScripts", () => {
  it("covers all 7 Reverb languages", () => {
    expect(new Set(voiceCloneScriptLanguages)).toEqual(
      new Set(["de", "en", "es", "fr", "it", "pl", "pt"]),
    )
    for (const language of voiceCloneScriptLanguages) {
      expect(getVoiceCloneScripts(language).length).toBeGreaterThan(0)
    }
  })

  it("has unique ids and non-empty scripts within the character limit", () => {
    const ids = voiceCloneScripts.map((script) => script.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const script of voiceCloneScripts) {
      expect(script.text.trim().length).toBeGreaterThan(0)
      expect(script.text.length).toBeLessThanOrEqual(MAX_SCRIPT_CHARS)
    }
  })

  it("filters scripts by language and looks up by id", () => {
    expect(getVoiceCloneScripts("en").length).toBeGreaterThanOrEqual(2)
    expect(
      getVoiceCloneScripts("de").every((s) => s.id.startsWith("de-")),
    ).toBe(true)
    expect(getVoiceCloneScript("en-1")?.text).toBeTruthy()
    expect(getVoiceCloneScript("missing")).toBeUndefined()
  })

  it("validates custom script text", () => {
    expect(validateScriptText("")).toBeTruthy()
    expect(validateScriptText("   ")).toBeTruthy()
    expect(validateScriptText("a".repeat(MAX_SCRIPT_CHARS + 1))).toBeTruthy()
    expect(validateScriptText("Read this out loud.")).toBeUndefined()
  })
})
