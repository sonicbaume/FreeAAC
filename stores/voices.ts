import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { isStoredVoice, type StoredVoice } from "../utils/voice"
import { zustandStorage } from "./middleware"

interface VoicesState {
  voices: StoredVoice[]
  actions: {
    addVoice: (voice: StoredVoice) => void
    removeVoice: (id: string) => void
    renameVoice: (id: string, name: string) => void
  }
}

export const useVoicesStore = create<VoicesState>()(
  persist(
    (set, get) => ({
      voices: [],
      actions: {
        addVoice: (voice) => {
          if (!isStoredVoice(voice)) return
          set({
            voices: [
              ...get().voices.filter((item) => item.id !== voice.id),
              voice,
            ],
          })
        },
        removeVoice: (id) =>
          set({ voices: get().voices.filter((voice) => voice.id !== id) }),
        renameVoice: (id, name) => {
          const trimmed = name.trim()
          if (!trimmed) return
          set({
            voices: get().voices.map((voice) =>
              voice.id === id ? { ...voice, name: trimmed } : voice,
            ),
          })
        },
      },
    }),
    {
      name: "voices",
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({ voices: state.voices }),
      merge: (persisted, current) => {
        const raw = (persisted as { voices?: unknown } | undefined)?.voices
        const voices = Array.isArray(raw) ? raw.filter(isStoredVoice) : []
        return { ...current, voices }
      },
    },
  ),
)

export const useClonedVoices = () => useVoicesStore((s) => s.voices)
export const useClonedVoice = (id?: string) =>
  useVoicesStore((s) => s.voices.find((voice) => voice.id === id))
export const useVoiceActions = () => useVoicesStore((s) => s.actions)
