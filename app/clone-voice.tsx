import { useLocales } from "expo-localization"
import { useRouter } from "expo-router"
import { Trash2 } from "lucide-react-native"
import { nanoid } from "nanoid/non-secure"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native"
import Toast from "react-native-toast-message"
import { useEncodeVoice, useTtsStatus } from "../components/AudioProvider"
import DialogConfirm from "../components/DialogConfirm"
import SettingsItem from "../components/Settings/Item"
import { Button, Text } from "../components/Styled"
import { useVoiceRecorder } from "../components/VoiceClone/useVoiceRecorder"
import { usePrefsActions, useSpeechOptions } from "../stores/prefs"
import { useClonedVoices, useVoiceActions } from "../stores/voices"
import {
  FONT_SIZE,
  GAP,
  ICON_SIZE,
  MAX_WIDTH,
  PADDING,
  RADIUS,
  useTheme,
} from "../utils/theme"
import { reverbLanguages } from "../utils/ttsModels"
import { MAX_VOICE_SECONDS, serializeVoice } from "../utils/voice"
import {
  CUSTOM_SCRIPT_ID,
  getVoiceCloneScript,
  getVoiceCloneScripts,
  validateScriptText,
} from "../utils/voiceCloneScripts"

const resolveInitialLanguage = (
  locales: ReturnType<typeof useLocales>,
  preferred?: string,
) => {
  const codes = reverbLanguages.map((language) => language.code)
  if (preferred && codes.includes(preferred)) return preferred
  for (const locale of locales) {
    const tag = locale.languageTag?.toLowerCase()
    if (!tag) continue
    const match = codes.find(
      (code) =>
        tag === code.toLowerCase() || tag.startsWith(`${code.toLowerCase()}-`),
    )
    if (match) return match
  }
  return "en"
}

export default function CloneVoice() {
  const theme = useTheme()
  const router = useRouter()
  const locales = useLocales()
  const speechOptions = useSpeechOptions()
  const { setSpeechOptions } = usePrefsActions()
  const clonedVoices = useClonedVoices()
  const { addVoice, removeVoice } = useVoiceActions()
  const encodeVoice = useEncodeVoice()
  const ttsStatus = useTtsStatus()
  const recorder = useVoiceRecorder()

  const [language, setLanguage] = useState(() =>
    resolveInitialLanguage(locales, speechOptions.language),
  )
  const [selectedScriptId, setSelectedScriptId] = useState(
    () =>
      getVoiceCloneScripts(
        resolveInitialLanguage(locales, speechOptions.language),
      )[0]?.id ?? CUSTOM_SCRIPT_ID,
  )
  const [customScript, setCustomScript] = useState("")
  const [voiceName, setVoiceName] = useState(
    () => `My voice ${clonedVoices.length + 1}`,
  )
  const [stage, setStage] = useState<"setup" | "encoding">("setup")
  const [isEncoding, setIsEncoding] = useState(false)
  const [encodeError, setEncodeError] = useState<string>()
  const [encodeAttempt, setEncodeAttempt] = useState(0)
  const [voiceToDelete, setVoiceToDelete] =
    useState<(typeof clonedVoices)[number]>()
  const encodeStartedRef = useRef(false)

  const scripts = useMemo(() => getVoiceCloneScripts(language), [language])
  const scriptText =
    selectedScriptId === CUSTOM_SCRIPT_ID ? customScript : (
      (getVoiceCloneScript(selectedScriptId)?.text ?? "")
    )
  const scriptError = validateScriptText(scriptText)
  const wordCount =
    scriptText.trim().length > 0 ? scriptText.trim().split(/\s+/).length : 0

  const clearRecordingIfAny = useCallback(() => {
    if (recorder.recordedAudio) recorder.clearRecording()
  }, [recorder])

  const handleLanguageChange = (next: string | undefined) => {
    if (!next || next === language || recorder.isRecording) return
    setLanguage(next)
    setSelectedScriptId(getVoiceCloneScripts(next)[0]?.id ?? CUSTOM_SCRIPT_ID)
    clearRecordingIfAny()
  }

  const handleScriptChange = (id: string | undefined) => {
    if (!id || recorder.isRecording) return
    setSelectedScriptId(id)
    clearRecordingIfAny()
  }

  const handleCustomScriptChange = (text: string) => {
    if (recorder.isRecording) return
    setCustomScript(text)
    clearRecordingIfAny()
  }

  const handleUseRecording = () => {
    if (!recorder.recordedAudio || scriptError) return
    recorder.stopPreview()
    setEncodeError(undefined)
    encodeStartedRef.current = false
    setStage("encoding")
  }

  const handleRetryEncode = () => {
    encodeStartedRef.current = false
    setEncodeError(undefined)
    setEncodeAttempt((attempt) => attempt + 1)
  }

  const handleDeleteVoice = () => {
    if (!voiceToDelete) return
    const remaining = clonedVoices.filter(
      (voice) => voice.id !== voiceToDelete.id,
    )
    removeVoice(voiceToDelete.id)
    if (speechOptions.voice === voiceToDelete.id) {
      setSpeechOptions({ voice: remaining[0]?.id })
    }
    setVoiceToDelete(undefined)
  }

  useEffect(() => {
    if (stage !== "encoding") return
    if (!encodeVoice || !ttsStatus.isReady) return
    if (encodeStartedRef.current) return
    const audio = recorder.recordedAudio
    if (!audio) return
    const transcript = scriptText.trim()
    const recordingLanguage = language
    encodeStartedRef.current = true
    ;(async () => {
      setIsEncoding(true)
      setEncodeError(undefined)
      try {
        const encoded = await encodeVoice(audio, transcript, recordingLanguage)
        const stored = serializeVoice(encoded, {
          id: nanoid(),
          name: voiceName.trim() || `My voice ${clonedVoices.length + 1}`,
          createdAt: Date.now(),
        })
        addVoice(stored)
        setSpeechOptions({
          engine: "cloned",
          voice: stored.id,
          language: stored.language,
        })
        Toast.show({ type: "success", text1: "Voice cloned" })
        router.back()
      } catch (e) {
        setEncodeError(e instanceof Error ? e.message : String(e))
      } finally {
        setIsEncoding(false)
      }
    })()
  }, [
    stage,
    encodeVoice,
    ttsStatus.isReady,
    recorder.recordedAudio,
    scriptText,
    language,
    voiceName,
    clonedVoices.length,
    addVoice,
    setSpeechOptions,
    router,
    encodeAttempt,
  ])

  if (Platform.OS === "web") {
    return (
      <ScrollView style={{ backgroundColor: theme.background }}>
        <View style={styles.container}>
          <Text>Voice cloning is only available on iOS and Android.</Text>
        </View>
      </ScrollView>
    )
  }

  if (stage === "encoding") {
    const waitingForModel = !ttsStatus.isReady || !encodeVoice
    return (
      <ScrollView style={{ backgroundColor: theme.background }}>
        <View style={styles.container}>
          <Text style={styles.sectionTitle}>Creating your voice</Text>
          {encodeError ?
            <View style={styles.centerBox}>
              <Text style={{ color: theme.error }}>{encodeError}</Text>
              <Button variant="primary" onPress={handleRetryEncode}>
                <Text style={{ color: theme.onPrimary }}>Try again</Text>
              </Button>
              <Button
                variant="outline"
                onPress={() => {
                  encodeStartedRef.current = false
                  setEncodeError(undefined)
                  setStage("setup")
                }}
              >
                <Text>Back</Text>
              </Button>
            </View>
          : <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={theme.onSurface} />
              <Text>
                {waitingForModel ?
                  (
                    ttsStatus.downloadProgress > 0 &&
                    ttsStatus.downloadProgress < 1
                  ) ?
                    `Downloading voice model: ${Math.round(ttsStatus.downloadProgress * 100)}%`
                  : "Loading voice model..."
                : isEncoding ?
                  "Encoding your voice..."
                : "Preparing..."}
              </Text>
            </View>
          }
        </View>
      </ScrollView>
    )
  }

  return (
    <ScrollView style={{ backgroundColor: theme.background }}>
      <View style={styles.container}>
        <Text style={styles.sectionTitle}>1. Choose a script</Text>
        <SettingsItem
          title="Language"
          description="Language of the script and recording"
          type="select"
          value={language}
          setValue={handleLanguageChange}
          items={reverbLanguages.map(({ code, name }) => ({
            label: name,
            value: code,
          }))}
        />
        <SettingsItem
          title="Script"
          description="Choose something to read aloud"
          type="select"
          value={selectedScriptId}
          setValue={handleScriptChange}
          items={[
            ...scripts.map((script) => ({
              label: script.title,
              value: script.id,
            })),
            { label: "Custom script", value: CUSTOM_SCRIPT_ID },
          ]}
        />
        {selectedScriptId === CUSTOM_SCRIPT_ID && (
          <TextInput
            value={customScript}
            onChangeText={handleCustomScriptChange}
            placeholder="Type the text you will read aloud..."
            placeholderTextColor={theme.outline}
            multiline
            style={[
              styles.input,
              styles.multilineInput,
              {
                backgroundColor: theme.surfaceContainer,
                color: theme.onSurface,
                borderColor: theme.outline,
              },
            ]}
          />
        )}
        <View
          style={[
            styles.scriptCard,
            { backgroundColor: theme.surfaceContainer },
          ]}
        >
          <Text style={styles.scriptText}>
            {scriptText || "Choose a script or enter custom text to read."}
          </Text>
        </View>
        <Text style={[styles.hint, { color: theme.onSurfaceVariant }]}>
          Read the script exactly as written. Your recording must match it word
          for word. {wordCount} word{wordCount === 1 ? "" : "s"}.
        </Text>
        {scriptError && (
          <Text style={{ color: theme.error }}>{scriptError}</Text>
        )}

        <Text style={styles.sectionTitle}>2. Record your voice</Text>
        {recorder.error && (
          <Text style={{ color: theme.error }}>{recorder.error}</Text>
        )}
        {recorder.isRecording ?
          <View
            style={[
              styles.recordCard,
              { backgroundColor: theme.surfaceContainer },
            ]}
          >
            <Text style={styles.timer}>
              {recorder.duration.toFixed(1)} / {MAX_VOICE_SECONDS.toFixed(0)} s
            </Text>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: theme.outlineVariant },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: theme.primary,
                    width: `${Math.min(
                      100,
                      (recorder.duration / MAX_VOICE_SECONDS) * 100,
                    )}%`,
                  },
                ]}
              />
            </View>
            <Button
              variant="destructive"
              onPress={() => void recorder.stopRecording()}
            >
              <Text style={{ color: theme.onError }}>Stop recording</Text>
            </Button>
          </View>
        : recorder.recordedAudio ?
          <View
            style={[
              styles.recordCard,
              { backgroundColor: theme.surfaceContainer },
            ]}
          >
            <Text style={styles.timer}>
              Recorded {recorder.recordedDuration.toFixed(1)} s
            </Text>
            <View style={styles.row}>
              <Button
                variant="secondary"
                onPress={() => {
                  if (recorder.isPreviewing) recorder.stopPreview()
                  else void recorder.playRecording()
                }}
              >
                <Text>
                  {recorder.isPreviewing ? "Stop preview" : "Play recording"}
                </Text>
              </Button>
              <Button
                variant="outline"
                onPress={() => {
                  recorder.clearRecording()
                  void recorder.startRecording()
                }}
              >
                <Text>Record again</Text>
              </Button>
            </View>
            <Text style={[styles.hint, { color: theme.onSurfaceVariant }]}>
              Voice name
            </Text>
            <TextInput
              value={voiceName}
              onChangeText={setVoiceName}
              placeholder="My voice"
              placeholderTextColor={theme.outline}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  color: theme.onSurface,
                  borderColor: theme.outline,
                },
              ]}
            />
            <Button
              variant="primary"
              disabled={Boolean(scriptError)}
              onPress={handleUseRecording}
            >
              <Text style={{ color: theme.onPrimary }}>Use recording</Text>
            </Button>
          </View>
        : <View
            style={[
              styles.recordCard,
              { backgroundColor: theme.surfaceContainer },
            ]}
          >
            <Text style={[styles.hint, { color: theme.onSurfaceVariant }]}>
              Record 5–15 seconds of clear speech (1–20 seconds maximum).
            </Text>
            <Button
              variant="primary"
              disabled={Boolean(scriptError)}
              onPress={() => void recorder.startRecording()}
            >
              <Text style={{ color: theme.onPrimary }}>Start recording</Text>
            </Button>
          </View>
        }

        {clonedVoices.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Saved voices</Text>
            {clonedVoices.map((voice) => (
              <View
                key={voice.id}
                style={[
                  styles.voiceRow,
                  { backgroundColor: theme.surfaceContainer },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: FONT_SIZE.md }}>{voice.name}</Text>
                  <Text
                    style={{
                      fontSize: FONT_SIZE.sm,
                      color: theme.onSurfaceVariant,
                    }}
                  >
                    {reverbLanguages.find(
                      (languageOption) =>
                        languageOption.code === voice.language,
                    )?.name ?? voice.language}
                  </Text>
                </View>
                <Button variant="ghost" onPress={() => setVoiceToDelete(voice)}>
                  <Trash2 size={ICON_SIZE.md} color={theme.error} />
                </Button>
              </View>
            ))}
          </>
        )}

        <DialogConfirm
          visible={voiceToDelete !== undefined}
          message={`Delete "${voiceToDelete?.name ?? ""}"?`}
          onCancel={() => setVoiceToDelete(undefined)}
          onConfirm={handleDeleteVoice}
        />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    width: MAX_WIDTH,
    maxWidth: "100%",
    padding: PADDING.xl,
    marginHorizontal: "auto",
    paddingBottom: 200,
    gap: GAP.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: "600",
  },
  scriptCard: {
    borderRadius: RADIUS.lg,
    padding: PADDING.xl,
  },
  scriptText: {
    fontSize: FONT_SIZE.lg,
    lineHeight: FONT_SIZE.lg * 1.5,
  },
  hint: {
    fontSize: FONT_SIZE.sm,
  },
  input: {
    borderRadius: RADIUS.md,
    padding: PADDING.lg,
    borderWidth: 1,
  },
  multilineInput: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  recordCard: {
    borderRadius: RADIUS.lg,
    padding: PADDING.xl,
    gap: GAP.lg,
  },
  timer: {
    fontSize: FONT_SIZE.lg,
    textAlign: "center",
  },
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.round,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: RADIUS.round,
  },
  row: {
    flexDirection: "row",
    gap: GAP.lg,
  },
  centerBox: {
    alignItems: "center",
    gap: GAP.lg,
    paddingVertical: PADDING.xxl,
  },
  voiceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: GAP.md,
    borderRadius: RADIUS.md,
    padding: PADDING.lg,
  },
})
