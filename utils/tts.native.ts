import {
  KokoroTtsModel,
  models,
  useTextToSpeech,
} from "react-native-executorch"
import { SpeechOptions } from "../stores/prefs"
import { korokoVoices } from "./consts"
import { ExecuTorchTtsModel } from "./types"

// DEFAULT picks the Core ML export on iOS devices and XNNPACK elsewhere.
const { EN_US, EN_GB } = models.textToSpeech.KOKORO
const kokoroModels: KokoroTtsModel<string>[] = [EN_US.DEFAULT, EN_GB.DEFAULT]

export const useTts = (options: SpeechOptions): ExecuTorchTtsModel => {
  const requested = options.voice ?? korokoVoices[0].identifier
  const model =
    kokoroModels.find((m) => requested in m.voices) ?? kokoroModels[0]
  const voice =
    requested in model.voices ? requested : korokoVoices[0].identifier
  const tts = useTextToSpeech(model, {
    preventLoad: options.engine !== "kokoro",
  })
  const synthesize = tts.synthesize
  return {
    error: tts.error,
    isReady: tts.isReady,
    downloadProgress: tts.downloadProgress / 100,
    synthesize:
      synthesize && ((text, speed) => synthesize(text, { voice, speed })),
    synthesizeStop: tts.synthesizeStop,
  }
}
