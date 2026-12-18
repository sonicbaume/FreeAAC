export type RecorderPermission = "unknown" | "granted" | "denied"

export interface VoiceRecorder {
  isStarting: boolean
  isRecording: boolean
  duration: number
  recordedAudio: Float32Array | undefined
  recordedDuration: number
  isPreviewing: boolean
  isPreviewLoading: boolean
  permission: RecorderPermission
  error: string | undefined
  startRecording: () => Promise<void>
  stopRecording: () => Promise<void>
  clearRecording: () => void
  playRecording: () => Promise<void>
  stopPreview: () => void
}
