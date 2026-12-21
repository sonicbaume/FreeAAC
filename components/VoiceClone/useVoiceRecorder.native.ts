import { useCallback, useEffect, useRef, useState } from "react"
import {
  AudioBufferSourceNode,
  AudioContext,
  AudioManager,
  AudioRecorder,
} from "react-native-audio-api"
import i18n from "../../utils/i18n"
import {
  concatFloat32,
  MAX_VOICE_SECONDS,
  MIN_VOICE_SECONDS,
  normalizeAudio,
  REVERB_SAMPLE_RATE,
} from "../../utils/voice"
import type { RecorderPermission, VoiceRecorder } from "./types"

const BUFFER_LENGTH = 2048
const MAX_VOICE_SAMPLES = MAX_VOICE_SECONDS * REVERB_SAMPLE_RATE

const configureRecordingSession = () => {
  AudioManager.setSystemOptions({
    ios: {
      category: "playAndRecord",
      mode: "default",
      options: ["defaultToSpeaker"],
    },
  })
}

const restorePlaybackSession = () => {
  AudioManager.setSystemOptions({
    ios: {
      category: "playback",
      mode: "spokenAudio",
      options: ["defaultToSpeaker"],
    },
  })
}

export const useVoiceRecorder = (): VoiceRecorder => {
  const [isStarting, setIsStarting] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [duration, setDuration] = useState(0)
  const [recordedAudio, setRecordedAudio] = useState<Float32Array>()
  const [recordedDuration, setRecordedDuration] = useState(0)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isPreviewLoading, setIsPreviewLoading] = useState(false)
  const [permission, setPermission] = useState<RecorderPermission>("unknown")
  const [error, setError] = useState<string>()

  const recorderRef = useRef<AudioRecorder | null>(null)
  const chunksRef = useRef<Float32Array[]>([])
  const totalFramesRef = useRef(0)
  const isRecordingRef = useRef(false)
  const startingRef = useRef(false)
  const previewRunRef = useRef(0)
  const audioContextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)

  const stopPreview = useCallback(() => {
    previewRunRef.current += 1
    try {
      sourceRef.current?.stop()
    } catch {
      // Source may already have ended.
    }
    sourceRef.current = null
    setIsPreviewLoading(false)
    setIsPreviewing(false)
    const context = audioContextRef.current
    if (context && context.state === "running") {
      void context.suspend()
    }
  }, [])

  const playRecording = useCallback(async () => {
    if (!recordedAudio || recordedAudio.length === 0) return
    stopPreview()
    const runId = ++previewRunRef.current
    setIsPreviewLoading(true)
    let context = audioContextRef.current
    if (!context) {
      context = new AudioContext({ sampleRate: REVERB_SAMPLE_RATE })
      audioContextRef.current = context
    }
    const activeContext = context
    try {
      if (activeContext.state === "suspended") {
        await activeContext.resume()
      }
      if (previewRunRef.current !== runId) return
      const buffer = activeContext.createBuffer(
        1,
        recordedAudio.length,
        REVERB_SAMPLE_RATE,
      )
      buffer.getChannelData(0).set(recordedAudio)
      const source = activeContext.createBufferSource()
      source.buffer = buffer
      source.connect(activeContext.destination)
      source.onended = () => {
        if (sourceRef.current === source) sourceRef.current = null
        setIsPreviewing(false)
        void activeContext.suspend()
      }
      sourceRef.current = source
      setIsPreviewLoading(false)
      setIsPreviewing(true)
      source.start()
    } catch (e) {
      if (previewRunRef.current === runId) {
        setError(e instanceof Error ? e.message : String(e))
        setIsPreviewLoading(false)
        setIsPreviewing(false)
      }
    }
  }, [recordedAudio, stopPreview])

  const stopRecording = useCallback(async () => {
    if (!isRecordingRef.current) return
    isRecordingRef.current = false
    setIsRecording(false)
    const recorder = recorderRef.current
    recorderRef.current = null
    if (recorder) {
      try {
        await recorder.stop()
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      }
      recorder.clearOnAudioReady()
    }
    restorePlaybackSession()
    const audio = concatFloat32(chunksRef.current)
    chunksRef.current = []
    totalFramesRef.current = 0
    const seconds = audio.length / REVERB_SAMPLE_RATE
    setDuration(seconds)
    if (seconds < MIN_VOICE_SECONDS) {
      setError(
        i18n.t("cloneVoice.recordTooShort", { seconds: MIN_VOICE_SECONDS }),
      )
      setRecordedAudio(undefined)
      setRecordedDuration(0)
      return
    }
    const trimmed =
      audio.length > MAX_VOICE_SAMPLES ?
        audio.subarray(0, MAX_VOICE_SAMPLES)
      : audio
    const normalized = normalizeAudio(trimmed)
    setError(undefined)
    setRecordedAudio(normalized)
    setRecordedDuration(normalized.length / REVERB_SAMPLE_RATE)
  }, [])

  const startRecording = useCallback(async () => {
    if (isRecordingRef.current || startingRef.current) return
    startingRef.current = true
    setIsStarting(true)
    setError(undefined)
    stopPreview()
    setRecordedAudio(undefined)
    setRecordedDuration(0)
    setDuration(0)
    try {
      let status = await AudioManager.checkRecordingPermissions()
      if (status !== "Granted") {
        status = await AudioManager.requestRecordingPermissions()
      }
      setPermission(status === "Granted" ? "granted" : "denied")
      if (status !== "Granted") {
        startingRef.current = false
        setIsStarting(false)
        setError(i18n.t("cloneVoice.micPermission"))
        return
      }
      configureRecordingSession()
      const recorder = new AudioRecorder()
      recorderRef.current = recorder
      chunksRef.current = []
      totalFramesRef.current = 0
      recorder.onError((event) => setError(event.message))
      const callbackResult = recorder.onAudioReady(
        {
          sampleRate: REVERB_SAMPLE_RATE,
          bufferLength: BUFFER_LENGTH,
          channelCount: 1,
        },
        (event) => {
          if (!isRecordingRef.current) return
          const channel = event.buffer.getChannelData(0)
          const chunk = new Float32Array(channel)
          chunksRef.current.push(chunk)
          totalFramesRef.current += chunk.length
          const seconds = totalFramesRef.current / REVERB_SAMPLE_RATE
          setDuration(seconds)
          if (seconds >= MAX_VOICE_SECONDS) {
            void stopRecording()
          }
        },
      )
      if (callbackResult.status === "error") {
        startingRef.current = false
        setIsStarting(false)
        setError(callbackResult.message)
        recorderRef.current = null
        restorePlaybackSession()
        return
      }
      isRecordingRef.current = true
      const startResult = await recorder.start()
      startingRef.current = false
      if (startResult.status === "error") {
        isRecordingRef.current = false
        setIsStarting(false)
        setIsRecording(false)
        setError(startResult.message)
        recorder.clearOnAudioReady()
        recorderRef.current = null
        restorePlaybackSession()
        return
      }
      setIsStarting(false)
      setIsRecording(true)
    } catch (e) {
      startingRef.current = false
      isRecordingRef.current = false
      setIsStarting(false)
      setIsRecording(false)
      restorePlaybackSession()
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [stopPreview, stopRecording])

  const clearRecording = useCallback(() => {
    stopPreview()
    setRecordedAudio(undefined)
    setRecordedDuration(0)
    setDuration(0)
    setError(undefined)
  }, [stopPreview])

  useEffect(() => {
    return () => {
      isRecordingRef.current = false
      const recorder = recorderRef.current
      recorderRef.current = null
      if (recorder) {
        recorder.clearOnAudioReady()
        void recorder.stop()
      }
      restorePlaybackSession()
      try {
        sourceRef.current?.stop()
      } catch {
        // Source may already have ended.
      }
      sourceRef.current = null
      const context = audioContextRef.current
      audioContextRef.current = null
      if (context) void context.close()
    }
  }, [])

  return {
    isStarting,
    isRecording,
    duration,
    recordedAudio,
    recordedDuration,
    isPreviewing,
    isPreviewLoading,
    permission,
    error,
    startRecording,
    stopRecording,
    clearRecording,
    playRecording,
    stopPreview,
  }
}
