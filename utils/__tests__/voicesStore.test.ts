import { useVoicesStore } from "../../stores/voices"
import type { StoredVoice } from "../voice"

const makeVoice = (overrides: Partial<StoredVoice> = {}): StoredVoice => ({
  id: "voice-1",
  name: "My voice",
  language: "en",
  transcript: "Hello world",
  codes: Array.from({ length: 8 * 100 }, (_, index) => index),
  createdAt: 1234567890,
  ...overrides,
})

describe("voices store", () => {
  beforeEach(() => {
    useVoicesStore.setState({ voices: [] })
  })

  it("adds valid voices and replaces an existing voice with the same id", () => {
    const { addVoice } = useVoicesStore.getState().actions
    addVoice(makeVoice())
    expect(useVoicesStore.getState().voices).toHaveLength(1)
    addVoice(makeVoice({ name: "Updated" }))
    expect(useVoicesStore.getState().voices).toEqual([
      makeVoice({ name: "Updated" }),
    ])
  })

  it("ignores malformed voices", () => {
    const { addVoice } = useVoicesStore.getState().actions
    addVoice(makeVoice({ codes: [1, 2, 3] }))
    addVoice(makeVoice({ transcript: " " }))
    expect(useVoicesStore.getState().voices).toHaveLength(0)
  })

  it("removes voices by id", () => {
    const { addVoice, removeVoice } = useVoicesStore.getState().actions
    addVoice(makeVoice({ id: "a" }))
    addVoice(makeVoice({ id: "b" }))
    removeVoice("a")
    expect(useVoicesStore.getState().voices.map((voice) => voice.id)).toEqual([
      "b",
    ])
  })

  it("renames voices and ignores empty names", () => {
    const { addVoice, renameVoice } = useVoicesStore.getState().actions
    addVoice(makeVoice())
    renameVoice("voice-1", "  New name  ")
    expect(useVoicesStore.getState().voices[0].name).toBe("New name")
    renameVoice("voice-1", "   ")
    expect(useVoicesStore.getState().voices[0].name).toBe("New name")
  })
})
