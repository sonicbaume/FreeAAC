import type { SpeechEngine, SpeechOptions } from "../stores/prefs"
import type { TtsLanguageOption, TtsVoiceOption } from "./ttsLabels"
import type { ExecuTorchTtsModel } from "./types"

export const useTts = (
  options: SpeechOptions,
  _language?: string,
): ExecuTorchTtsModel | undefined => {
  return undefined
}

export const getAvailableEngines = (
  engines: readonly SpeechEngine[],
  _language?: string,
) => engines.filter((engine) => engine === "device")

export const getEngineLanguages = (
  _engine: SpeechEngine,
): TtsLanguageOption[] | undefined => undefined

export const getModelVoices = (_engine: SpeechEngine): TtsVoiceOption[] => []
