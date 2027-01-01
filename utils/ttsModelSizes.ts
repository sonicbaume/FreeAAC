import type { SpeechEngine } from "../stores/prefs"

const MB = 1024 * 1024

// Approximate download sizes (in MiB) of the ExecuTorch TTS model files,
// including all voices/phonemizer assets downloaded with each model config.
// `utils/__tests__/ttsModelSizes.test.ts` checks these against the real
// react-native-executorch model registry and fails if they drift too far.
export const ttsModelDownloadSizesMB = {
  supertonic: 141,
  kokoro: 350,
  reverb: 393,
  cloned: 774,
} as const

export type NeuralSpeechEngine = keyof typeof ttsModelDownloadSizesMB

export const isNeuralSpeechEngine = (
  engine: SpeechEngine,
): engine is NeuralSpeechEngine => engine !== "device"

export const getTtsModelDownloadSizeMB = (engine: SpeechEngine) =>
  isNeuralSpeechEngine(engine) ? ttsModelDownloadSizesMB[engine] : undefined

export const getTtsModelDownloadSizeBytes = (engine: NeuralSpeechEngine) =>
  ttsModelDownloadSizesMB[engine] * MB
