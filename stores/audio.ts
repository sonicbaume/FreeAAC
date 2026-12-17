import { SpeechOptions } from "expo-speech"
import { create } from "zustand"
import type { EncodedVoice } from "../utils/voice"

interface TtsStatus {
  isReady: boolean
  downloadProgress: number
}

export type EncodeVoice = (
  audio: Float32Array,
  transcript: string,
  language: string,
) => Promise<EncodedVoice>

interface AudioState {
  speak: (text: string, options?: Partial<SpeechOptions>) => Promise<void>
  stopSpeaking: () => void
  encodeVoice: EncodeVoice | undefined
  ttsStatus: TtsStatus
  actions: {
    setSpeak: (
      callback: (
        text: string,
        options?: Partial<SpeechOptions>,
      ) => Promise<void>,
    ) => void
    setStopSpeaking: (callback: () => void) => void
    setEncodeVoice: (callback: EncodeVoice | undefined) => void
    setTtsStatus: (ttsStatus: TtsStatus) => void
  }
}
export const useAudioStore = create<AudioState>((set) => ({
  speak: async (text: string) => {},
  stopSpeaking: () => {},
  encodeVoice: undefined,
  ttsStatus: {
    isReady: false,
    downloadProgress: 0,
  },
  actions: {
    setSpeak: (callback) => set({ speak: callback }),
    setStopSpeaking: (callback) => set({ stopSpeaking: callback }),
    setEncodeVoice: (callback) => set({ encodeVoice: callback }),
    setTtsStatus: (ttsStatus) => set({ ttsStatus }),
  },
}))

export const useSpeak = () => useAudioStore((s) => s.speak)
export const useStopSpeaking = () => useAudioStore((s) => s.stopSpeaking)
export const useEncodeVoice = () => useAudioStore((s) => s.encodeVoice)
export const useTtsStatus = () => useAudioStore((s) => s.ttsStatus)
export const useAudioActions = () => useAudioStore((s) => s.actions)
