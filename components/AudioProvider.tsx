import { useLocales } from "expo-localization"
import * as Speech from "expo-speech"
import { SpeechOptions } from "expo-speech"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react"
import { Platform } from "react-native"
import {
  AudioBuffer,
  AudioBufferSourceNode,
  AudioContext,
  AudioManager,
} from "react-native-audio-api"
import { useLanguage, usePrefsActions, useSpeechOptions } from "../stores/prefs"
import { handleError } from "../utils/error"
import i18n, { getDeviceLanguage } from "../utils/i18n"
import { getAvailableEngines, useTts } from "../utils/tts"
import { EncodeVoice, TtsChunk } from "../utils/types"

/**
 * Converts an audio vector (Float32Array) to an AudioBuffer for playback
 * @param audioVector - The generated audio samples from the model
 * @param sampleRate - The sample rate (Kokoro/Reverb: 24000 Hz, Supertonic: 44100 Hz)
 * @returns AudioBuffer ready for playback
 */
const createAudioBufferFromVector = (
  audioVector: Float32Array,
  audioContext: AudioContext | null = null,
  sampleRate: number = 24000,
): AudioBuffer => {
  if (audioContext == null) audioContext = new AudioContext({ sampleRate })

  const audioBuffer = audioContext.createBuffer(
    1,
    audioVector.length,
    sampleRate,
  )
  const channelData = audioBuffer.getChannelData(0)
  channelData.set(audioVector)

  return audioBuffer
}

export interface TtsStatus {
  isReady: boolean
  downloadProgress: number
  error: Error | undefined
}

interface AudioContextValue {
  speak: (text: string, options?: Partial<SpeechOptions>) => Promise<void>
  ttsStatus: TtsStatus
  encodeVoice: EncodeVoice | undefined
}

const AudioPlaybackContext = createContext<AudioContextValue | null>(null)

export function AudioProvider({ children }: { children: ReactNode }) {
  const audioContextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode>(null)
  const onNextResolveRef = useRef<(() => void) | null>(null)
  const runIdRef = useRef(0)
  const activeStopRef = useRef<(() => void) | undefined>(undefined)
  const speechOptions = useSpeechOptions()
  const languagePref = useLanguage()
  useLocales() // re-render when device language changes
  const language = languagePref ?? getDeviceLanguage()
  const { setSpeechOptions } = usePrefsActions()
  const engine =
    getAvailableEngines([speechOptions.engine], language).length > 0 ?
      speechOptions.engine
    : "device"

  // handle device language changes
  useEffect(() => {
    if (engine !== speechOptions.engine) {
      setSpeechOptions({ engine })
    }
  }, [engine, speechOptions.engine, setSpeechOptions])

  const ttsOptions = useMemo(
    () => ({ ...speechOptions, engine }),
    [speechOptions, engine],
  )
  const model = useTts(ttsOptions, language)

  const cancelPlayback = useCallback(() => {
    runIdRef.current += 1
    activeStopRef.current?.()
    activeStopRef.current = undefined
    onNextResolveRef.current?.()
    onNextResolveRef.current = null
    try {
      sourceRef.current?.stop()
    } catch {
      // Source may already have ended.
    }
    sourceRef.current = null
  }, [])

  const modelReady = model?.isReady ?? false
  useEffect(() => {
    if (!modelReady) cancelPlayback()
  }, [modelReady, cancelPlayback])

  const speak = useCallback(
    async (inputText: string, options?: Partial<SpeechOptions>) => {
      let text = inputText.trim()
      if (!text) return

      if (ttsOptions.engine === "device") {
        cancelPlayback()
        Speech.stop()
        if (text === "I") text = "i" // avoid "capital I" output
        Speech.speak(text, {
          ...ttsOptions,
          language: languagePref,
          ...options,
        })
        return
      }

      if (!model?.isReady || !model.synthesize) return
      const audioContext = audioContextRef.current
      if (!audioContext) return

      // Stop whatever is currently playing/synthesizing so the new text starts
      // immediately.
      cancelPlayback()
      const runId = ++runIdRef.current
      activeStopRef.current = model.synthesizeStop

      try {
        if (audioContext.state === "suspended") {
          await audioContext.resume()
        }
        if (runIdRef.current !== runId) return

        const onNext = async (chunk: TtsChunk) => {
          return new Promise<void>((resolve) => {
            if (runIdRef.current !== runId) return resolve()
            const audioBuffer = createAudioBufferFromVector(
              chunk.audio,
              audioContext,
              chunk.sampleRate,
            )

            const source = (sourceRef.current = audioContext.createBufferSource(
              { pitchCorrection: true },
            ))
            source.buffer = audioBuffer
            source.playbackRate.value = chunk.playbackRate ?? 1
            source.connect(audioContext.destination)

            source.onended = () => {
              if (onNextResolveRef.current === resolve) {
                onNextResolveRef.current = null
              }
              resolve()
            }
            onNextResolveRef.current = resolve

            source.start()
          })
        }

        for await (const chunk of model.synthesize(
          inputText,
          ttsOptions.rate,
        )) {
          if (runIdRef.current !== runId) break
          await onNext(chunk)
          if (runIdRef.current !== runId) break
        }
      } catch (e) {
        if (runIdRef.current === runId) {
          handleError(e)
        }
      } finally {
        if (runIdRef.current === runId) {
          activeStopRef.current = undefined
          if (audioContextRef.current === audioContext) {
            await audioContext.suspend()
          }
        }
      }
    },
    [ttsOptions, languagePref, model, cancelPlayback],
  )

  const ttsStatus = useMemo<TtsStatus>(
    () => ({
      isReady: model?.isReady ?? false,
      downloadProgress: model?.downloadProgress ?? 0,
      error: model?.error,
    }),
    [model?.isReady, model?.downloadProgress, model?.error],
  )

  const encodeVoice = model?.encodeVoice

  const value = useMemo<AudioContextValue>(
    () => ({ speak, ttsStatus, encodeVoice }),
    [speak, ttsStatus, encodeVoice],
  )

  const sampleRate = model?.sampleRate ?? 24000

  useEffect(() => {
    if (Platform.OS === "web") return

    AudioManager.setSystemOptions({
      ios: {
        category: "playback",
        mode: "spokenAudio",
        options: ["defaultToSpeaker"],
      },
    })
  }, [])

  useEffect(() => {
    if (Platform.OS === "web") return

    const audioContext = new AudioContext({ sampleRate })
    audioContext.suspend()
    audioContextRef.current = audioContext

    return () => {
      cancelPlayback()
      audioContext.close()
      if (audioContextRef.current === audioContext) {
        audioContextRef.current = null
      }
    }
  }, [sampleRate, cancelPlayback])

  return (
    <AudioPlaybackContext.Provider value={value}>
      {children}
    </AudioPlaybackContext.Provider>
  )
}

const useAudio = () => {
  const context = useContext(AudioPlaybackContext)
  if (!context) {
    throw new Error(i18n.t("errors.useAudioOutsideProvider"))
  }
  return context
}

export const useSpeak = () => useAudio().speak
export const useTtsStatus = () => useAudio().ttsStatus
export const useEncodeVoice = () => useAudio().encodeVoice
