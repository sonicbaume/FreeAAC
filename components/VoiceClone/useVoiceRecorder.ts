import { useMemo } from "react"
import type { VoiceRecorder } from "./types"

export const useVoiceRecorder = (): VoiceRecorder =>
  useMemo(
    () => ({
      isStarting: false,
      isRecording: false,
      duration: 0,
      recordedAudio: undefined,
      recordedDuration: 0,
      isPreviewing: false,
      isPreviewLoading: false,
      permission: "denied",
      error: "Voice recording is only available on iOS and Android",
      startRecording: async () => {},
      stopRecording: async () => {},
      clearRecording: () => {},
      playRecording: async () => {},
      stopPreview: () => {},
    }),
    [],
  )
