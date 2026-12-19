import { useRouter } from "expo-router"
import {
  Info,
  Mic,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
} from "lucide-react-native"
import { nanoid } from "nanoid/non-secure"
import { useTranslation } from "react-i18next"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native"
import Toast from "react-native-toast-message"
import { useEncodeVoice, useTtsStatus } from "../components/AudioProvider"
import { Button, Text } from "../components/Styled"
import { useVoiceRecorder } from "../components/VoiceClone/useVoiceRecorder"
import { usePrefsActions, useSpeechOptions } from "../stores/prefs"
import { useVoiceActions } from "../stores/voices"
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

export default function CloneVoice() {
  const theme = useTheme()
  const { t } = useTranslation()
  const router = useRouter()
  const speechOptions = useSpeechOptions()
  const { setSpeechOptions } = usePrefsActions()
  const { addVoice } = useVoiceActions()
  const encodeVoice = useEncodeVoice()
  const ttsStatus = useTtsStatus()
  const recorder = useVoiceRecorder()

  const language =
    reverbLanguages.find(
      (languageOption) => languageOption.code === speechOptions.language,
    )?.code ?? "en"
  const scripts = useMemo(() => getVoiceCloneScripts(language), [language])

  const [selectedScriptId, setSelectedScriptId] = useState(
    () => scripts[0]?.id ?? CUSTOM_SCRIPT_ID,
  )
  const [customScript, setCustomScript] = useState("")
  const [voiceName, setVoiceName] = useState("")
  const [stage, setStage] = useState<"setup" | "encoding">("setup")
  const [isEncoding, setIsEncoding] = useState(false)
  const [encodeError, setEncodeError] = useState<string>()
  const [encodeAttempt, setEncodeAttempt] = useState(0)
  const encodeStartedRef = useRef(false)
  const carouselRef = useRef<ScrollView>(null)

  const activeScriptId =
    (
      selectedScriptId === CUSTOM_SCRIPT_ID ||
      scripts.some((script) => script.id === selectedScriptId)
    ) ?
      selectedScriptId
    : (scripts[0]?.id ?? CUSTOM_SCRIPT_ID)
  const scriptText =
    activeScriptId === CUSTOM_SCRIPT_ID ? customScript : (
      (getVoiceCloneScript(activeScriptId)?.text ?? "")
    )
  const scriptError = validateScriptText(scriptText)
  const { width: windowWidth } = useWindowDimensions()
  const carouselWidth = Math.min(windowWidth, MAX_WIDTH)
  const cardWidth = Math.min(300, carouselWidth - 48)
  const sidePadding = Math.max(0, (carouselWidth - cardWidth) / 2)
  const snapInterval = cardWidth + GAP.lg

  const clearRecordingIfAny = useCallback(() => {
    if (recorder.recordedAudio) recorder.clearRecording()
  }, [recorder])

  const handleScriptChange = (id: string | undefined) => {
    if (!id || recorder.isRecording) return
    setSelectedScriptId(id)
    clearRecordingIfAny()
  }

  const handleCarouselScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / snapInterval)
    const clamped = Math.max(0, Math.min(scripts.length, index))
    const id = clamped < scripts.length ? scripts[clamped].id : CUSTOM_SCRIPT_ID
    if (id !== activeScriptId) handleScriptChange(id)
  }

  const handleCustomScriptChange = (text: string) => {
    if (recorder.isRecording) return
    setCustomScript(text)
    setSelectedScriptId(CUSTOM_SCRIPT_ID)
    clearRecordingIfAny()
  }

  const handleUseRecording = () => {
    if (!recorder.recordedAudio || scriptError || !voiceName.trim()) return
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
          name: voiceName.trim(),
          createdAt: Date.now(),
        })
        addVoice(stored)
        setSpeechOptions({
          engine: "cloned",
          voice: stored.id,
          language: stored.language,
        })
        Toast.show({ type: "success", text1: t("cloneVoice.cloned") })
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
    addVoice,
    setSpeechOptions,
    router,
    encodeAttempt,
    t,
  ])

  if (Platform.OS === "web") {
    return (
      <ScrollView style={{ backgroundColor: theme.background }}>
        <View style={styles.container}>
          <Text>{t("cloneVoice.webUnavailable")}</Text>
        </View>
      </ScrollView>
    )
  }

  if (stage === "encoding") {
    const waitingForModel = !ttsStatus.isReady || !encodeVoice
    return (
      <ScrollView style={{ backgroundColor: theme.background }}>
        <View style={styles.container}>
          {encodeError ?
            <View style={styles.centerBox}>
              <Text style={{ color: theme.error }}>{encodeError}</Text>
              <Button variant="primary" onPress={handleRetryEncode}>
                <Text style={{ color: theme.onPrimary }}>
                  {t("cloneVoice.tryAgain")}
                </Text>
              </Button>
              <Button
                variant="outline"
                onPress={() => {
                  encodeStartedRef.current = false
                  setEncodeError(undefined)
                  setStage("setup")
                }}
              >
                <Text>{t("cloneVoice.back")}</Text>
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
                    t("cloneVoice.downloadingModel", {
                      percent: Math.round(ttsStatus.downloadProgress * 100),
                    })
                  : t("cloneVoice.loadingModel")
                : isEncoding ?
                  t("cloneVoice.encoding")
                : t("cloneVoice.preparing")}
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
        <ScrollView
          ref={carouselRef}
          horizontal
          scrollEnabled={!recorder.isRecording}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={snapInterval}
          scrollEventThrottle={16}
          onScroll={handleCarouselScroll}
          onMomentumScrollEnd={handleCarouselScroll}
          style={styles.carousel}
          contentContainerStyle={[
            styles.carouselContent,
            { paddingHorizontal: sidePadding },
          ]}
        >
          {scripts.map((script) => {
            const selected = activeScriptId === script.id
            return (
              <View
                key={script.id}
                style={[
                  styles.scriptCard,
                  {
                    width: cardWidth,
                    backgroundColor: theme.surfaceContainer,
                    borderColor: selected ? theme.primary : "transparent",
                  },
                ]}
              >
                <Text style={styles.scriptText}>{script.text}</Text>
              </View>
            )
          })}
          <View
            style={[
              styles.scriptCard,
              {
                width: cardWidth,
                backgroundColor: theme.surfaceContainer,
                borderColor:
                  activeScriptId === CUSTOM_SCRIPT_ID ?
                    theme.primary
                  : "transparent",
              },
            ]}
          >
            <Text style={styles.scriptTitle}>
              {t("cloneVoice.customScript")}
            </Text>
            <TextInput
              value={customScript}
              onChangeText={handleCustomScriptChange}
              onFocus={() => {
                if (!recorder.isRecording) {
                  carouselRef.current?.scrollTo({
                    x: scripts.length * snapInterval,
                    animated: true,
                  })
                }
              }}
              editable={!recorder.isRecording}
              placeholder={t("cloneVoice.customScriptPlaceholder")}
              placeholderTextColor={theme.outline}
              multiline
              style={[
                styles.customInput,
                {
                  backgroundColor: theme.surface,
                  color: theme.onSurface,
                  borderColor: theme.outline,
                },
              ]}
            />
          </View>
        </ScrollView>
        <View style={styles.infoRow}>
          <Info size={ICON_SIZE.md} color={theme.onSurfaceVariant} />
          <Text style={[styles.hint, { color: theme.onSurfaceVariant }]}>
            {t("cloneVoice.scriptHint")}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <ShieldCheck size={ICON_SIZE.md} color={theme.onSurfaceVariant} />
          <Text style={[styles.privacyText, { color: theme.onSurfaceVariant }]}>
            {t("cloneVoice.privacyHint")}
          </Text>
        </View>
        {scriptError && (
          <Text style={{ color: theme.error }}>{scriptError}</Text>
        )}

        {recorder.error && (
          <Text style={{ color: theme.error }}>{recorder.error}</Text>
        )}
        {recorder.isStarting ?
          <View
            style={[
              styles.recordCard,
              { backgroundColor: theme.surfaceContainer },
            ]}
          >
            <Button
              variant="ghost"
              accessibilityLabel={t("cloneVoice.startingRecording")}
              disabled
              style={[styles.roundButton, { backgroundColor: theme.error }]}
            >
              <ActivityIndicator size="small" color={theme.onError} />
            </Button>
          </View>
        : recorder.isRecording ?
          <View
            style={[
              styles.recordCard,
              { backgroundColor: theme.surfaceContainer },
            ]}
          >
            <Text style={styles.timer}>
              {t("cloneVoice.timer", {
                duration: recorder.duration.toFixed(1),
                max: MAX_VOICE_SECONDS.toFixed(0),
              })}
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
              variant="ghost"
              accessibilityLabel={t("cloneVoice.stopRecording")}
              onPress={() => void recorder.stopRecording()}
              style={[styles.roundButton, { backgroundColor: theme.error }]}
            >
              <Square size={ICON_SIZE.lg} color={theme.onError} />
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
              {t("cloneVoice.recordedDuration", {
                seconds: recorder.recordedDuration.toFixed(1),
              })}
            </Text>
            <View style={styles.iconRow}>
              <Button
                variant="secondary"
                accessibilityLabel={
                  recorder.isPreviewLoading ? t("cloneVoice.loadingPreview")
                  : recorder.isPreviewing ? t("cloneVoice.stopPreview")
                  : t("cloneVoice.playRecording")
                }
                disabled={recorder.isPreviewLoading}
                onPress={() => {
                  if (recorder.isPreviewing) recorder.stopPreview()
                  else void recorder.playRecording()
                }}
                style={styles.roundButton}
              >
                {recorder.isPreviewLoading ?
                  <ActivityIndicator size="small" color={theme.onSecondary} />
                : recorder.isPreviewing ?
                  <Square size={ICON_SIZE.lg} color={theme.onSecondary} />
                : <Play size={ICON_SIZE.lg} color={theme.onSecondary} />}
              </Button>
              <Button
                variant="secondary"
                accessibilityLabel={t("cloneVoice.recordAgain")}
                onPress={() => {
                  recorder.clearRecording()
                  void recorder.startRecording()
                }}
                style={styles.roundButton}
              >
                <RotateCcw size={ICON_SIZE.lg} color={theme.onSecondary} />
              </Button>
            </View>
            <Text style={[styles.hint, { color: theme.onSurfaceVariant }]}>
              {t("cloneVoice.voiceName")}
            </Text>
            <TextInput
              value={voiceName}
              onChangeText={setVoiceName}
              placeholder={t("cloneVoice.voiceNamePlaceholder")}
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
              disabled={Boolean(scriptError) || !voiceName.trim()}
              onPress={handleUseRecording}
            >
              <Text style={{ color: theme.onPrimary }}>
                {t("cloneVoice.saveVoice")}
              </Text>
            </Button>
          </View>
        : <View
            style={[
              styles.recordCard,
              { backgroundColor: theme.surfaceContainer },
            ]}
          >
            <Text style={[styles.hint, { color: theme.onSurfaceVariant }]}>
              {t("cloneVoice.recordPrompt")}
            </Text>
            <Button
              variant="ghost"
              accessibilityLabel={t("cloneVoice.startRecording")}
              disabled={Boolean(scriptError)}
              onPress={() => void recorder.startRecording()}
              style={[styles.roundButton, { backgroundColor: theme.error }]}
            >
              <Mic size={ICON_SIZE.xl} color={theme.onError} />
            </Button>
          </View>
        }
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
  carousel: {
    marginHorizontal: -PADDING.xl,
  },
  carouselContent: {
    gap: GAP.lg,
  },
  scriptCard: {
    minHeight: 210,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    padding: PADDING.xl,
    gap: GAP.md,
  },
  scriptTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: "600",
  },
  scriptText: {
    fontSize: FONT_SIZE.md,
    lineHeight: FONT_SIZE.md * 1.5,
  },
  customInput: {
    flex: 1,
    minHeight: 140,
    borderRadius: RADIUS.md,
    padding: PADDING.lg,
    borderWidth: 1,
    textAlignVertical: "top",
  },
  hint: {
    fontSize: FONT_SIZE.sm,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: GAP.md,
    paddingHorizontal: PADDING.lg,
  },
  privacyText: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
  },
  input: {
    alignSelf: "stretch",
    borderRadius: RADIUS.md,
    padding: PADDING.lg,
    borderWidth: 1,
  },
  recordCard: {
    borderRadius: RADIUS.lg,
    padding: PADDING.xl,
    gap: GAP.lg,
    alignItems: "center",
  },
  timer: {
    fontSize: FONT_SIZE.lg,
    textAlign: "center",
  },
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.round,
    overflow: "hidden",
    alignSelf: "stretch",
  },
  progressFill: {
    height: "100%",
    borderRadius: RADIUS.round,
  },
  roundButton: {
    width: 72,
    height: 72,
    borderRadius: RADIUS.round,
    padding: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  iconRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: GAP.xl,
  },
  centerBox: {
    alignItems: "center",
    gap: GAP.lg,
    paddingVertical: PADDING.xxl,
  },
})
