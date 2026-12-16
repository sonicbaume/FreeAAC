import * as Speech from "expo-speech"
import { SpeechOptions } from "expo-speech"
import { useCallback, useEffect, useRef, useState } from "react"
import { Platform } from "react-native"
import {
  AudioBuffer,
  AudioBufferSourceNode,
  AudioContext,
  AudioManager,
} from "react-native-audio-api"
import { useAudioActions } from "../stores/audio"
import { useSpeechOptions } from "../stores/prefs"
import { handleError } from "../utils/error"
import { useTts } from "../utils/tts"
import { TtsChunk } from "../utils/types"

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

export default function AudioController() {
  const [isPlaying, setIsPlaying] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode>(null)
  const speechOptions = useSpeechOptions()
  const { setSpeak, setTtsStatus } = useAudioActions()

  const model = useTts(speechOptions)
  useEffect(() => {
    if (!model) return
    const { isReady, downloadProgress } = model
    setTtsStatus({ isReady, downloadProgress })
  }, [model, setTtsStatus])

  const speak = useCallback(
    async (inputText: string, options?: Partial<SpeechOptions>) => {
      let text = inputText.trim()
      if (!text) return

      if (speechOptions.engine === "device") {
        Speech.stop()
        if (text === "I") text = "i" // avoid "capital I" output
        // `language` is the neural model language, not a device voice option.
        Speech.speak(text, {
          ...speechOptions,
          language: undefined,
          ...options,
        })
        return
      }

      if (!model?.synthesize || isPlaying) return
      const audioContext = audioContextRef.current
      if (!audioContext) return
      setIsPlaying(true)

      try {
        if (audioContext.state === "suspended") {
          await audioContext.resume()
        }

        const onNext = async (chunk: TtsChunk) => {
          return new Promise<void>((resolve) => {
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

            source.onended = () => resolve()

            source.start()
          })
        }

        const onEnd = async () => {
          setIsPlaying(false)
          await audioContext.suspend()
        }

        for await (const chunk of model.synthesize(
          inputText,
          speechOptions.rate,
        )) {
          await onNext(chunk)
        }
        await onEnd()
      } catch (e) {
        handleError(e)
        setIsPlaying(false)
      }
    },
    [speechOptions, model, isPlaying],
  )

  useEffect(() => setSpeak(speak), [setSpeak, speak])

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
      audioContext.close()
      if (audioContextRef.current === audioContext) {
        audioContextRef.current = null
      }
    }
  }, [sampleRate])

  return null
}
