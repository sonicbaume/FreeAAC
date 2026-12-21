import { useMemo } from "react"
import i18n from "../../utils/i18n"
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
      error: i18n.t("cloneVoice.webRecorderError"),
      startRecording: async () => {},
      stopRecording: async () => {},
      clearRecording: () => {},
      playRecording: async () => {},
      stopPreview: () => {},
    }),
    [],
  )
