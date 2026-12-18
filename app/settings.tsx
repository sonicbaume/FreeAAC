import * as Application from "expo-application"
import { useAssets } from "expo-asset"
import { Image } from "expo-image"
import { useLocales } from "expo-localization"
import { Link, useRouter } from "expo-router"
import { getAvailableVoicesAsync } from "expo-speech"
import {
  Bug,
  Hand,
  History,
  Image as ImageIcon,
  Info,
  Lightbulb,
  LucideIcon,
  Monitor,
  Save,
  Shield,
  Speech,
} from "lucide-react-native"
import { useEffect, useState } from "react"
import { Platform, ScrollView, StyleSheet, View } from "react-native"
import Toast from "react-native-toast-message"
import { useSpeak } from "../components/AudioProvider"
import DialogConfirm from "../components/DialogConfirm"
import GithubIcon from "../components/Icons/Github"
import SettingsHeader from "../components/Settings/Header"
import SettingsItem from "../components/Settings/Item"
import LinkButton from "../components/Settings/LinkButton"
import PreviewButton from "../components/Settings/PreviewButton"
import TtsStatus from "../components/Settings/TtsStatus"
import { Text } from "../components/Styled"
import { useHistory, usePagesetActions, useShouldLog } from "../stores/boards"
import {
  ButtonViewOption,
  buttonViewOptions,
  ImageFormat,
  imageFormats,
  PreventExitOption,
  SpeechEngine,
  speechEngines,
  useAllPrefs,
  useBackButton,
  useButtonView,
  useClearMessageOnPlay,
  useDebounceTime,
  useGoHomeOnPress,
  useImageFormat,
  useImageMaxLength,
  useLabelLocation,
  useMessageWindowLocation,
  usePlayOnPress,
  usePrefsActions,
  usePreventExit,
  useResizeImages,
  useShowBackspace,
  useShowShareButton,
  useSpeechOptions,
  useTileSpacing,
  useVocaliseLinkButtons,
} from "../stores/prefs"
import { useClonedVoices, useVoiceActions } from "../stores/voices"
import {
  appName,
  BackButton,
  backButtonValues,
  debounceValues,
  imageMaxLengthValues,
  preventExitValues,
  speechPitchValues,
  speechRateValues,
  tileSpacingValues,
} from "../utils/consts"
import { handleError } from "../utils/error"
import { exportLogs, importPrefsFile } from "../utils/file"
import { saveObjectAs } from "../utils/io"
import {
  FONT_SIZE,
  GAP,
  ICON_SIZE,
  MAX_WIDTH,
  PADDING,
  useTheme,
} from "../utils/theme"
import {
  getRatePreviewText,
  getVoicePreviewText,
  kokoroLanguages,
  kokoroVoices,
  reverbLanguages,
  reverbVoices,
  supertonicLanguages,
  supertonicVoices,
} from "../utils/ttsModels"
import type { StoredVoice } from "../utils/voice"

const tagToCode = (langTag: string) => langTag.split(/[-_]+/)[0]
const harmoniseTag = (langTag: string) => langTag.replace("_", "-")

export const getVoiceOptions = async (
  engine: SpeechEngine,
  deviceLangCodes: string[],
  language?: string,
  clonedVoices: StoredVoice[] = [],
) => {
  if (engine === "cloned") {
    return clonedVoices.map((voice) => ({
      value: voice.id,
      label: voice.name,
      langTag: voice.language,
    }))
  }

  const voices = (
    engine === "device" ? await getAvailableVoicesAsync()
    : engine === "kokoro" ? kokoroVoices
    : engine === "supertonic" ? supertonicVoices
    : engine === "reverb" ? reverbVoices
    : []).map((v) => ({
    identifier: v.identifier,
    name: v.name,
    language: v.language ?? "",
  }))

  const toOption = (v: (typeof voices)[number]) => ({
    value: v.identifier,
    label: v.name,
    langTag: v.language,
  })

  if (engine === "supertonic") {
    return voices.map(toOption)
  }

  if (engine === "reverb") {
    const matchingVoices = voices.filter(
      (v) => language === undefined || v.language === language,
    )
    return (matchingVoices.length > 0 ? matchingVoices : voices).map(toOption)
  }

  if (engine === "kokoro") {
    const matchingVoices = voices.filter(
      (v) => language === undefined || v.language === language,
    )
    return (matchingVoices.length > 0 ? matchingVoices : voices).map(toOption)
  }

  const allVoiceLangCodes = [
    ...new Set(voices.map((l) => tagToCode(l.language))),
  ]
  const matchingLangCodes = allVoiceLangCodes.filter((l) =>
    deviceLangCodes.includes(harmoniseTag(l)),
  )
  let localVoices = voices.filter((v) =>
    matchingLangCodes.includes(tagToCode(v.language)),
  )
  if (localVoices.length < 2) localVoices = voices
  return localVoices.map(toOption)
}

const buttonViewLabels: Record<ButtonViewOption, string> = {
  both: "Symbol and text",
  symbol: "Symbol only",
  text: "Text only",
}
const imageFormatLabels: Record<ImageFormat, string> = {
  webp: "WebP",
  jpeg: "JPEG",
  png: "PNG",
}
const speechEngineLabels: Record<SpeechEngine, string> = {
  device: "🤖 System TTS",
  supertonic:
    Platform.OS === "web" ? "✨ Supertonic (mobile only)" : "✨ Supertonic",
  kokoro: Platform.OS === "web" ? "✨ Kokoro (mobile only)" : "✨ Kokoro",
  reverb: Platform.OS === "web" ? "✨ Reverb (mobile only)" : "✨ Reverb",
  cloned:
    Platform.OS === "web" ? "🎙️ Cloned voice (mobile only)" : "🎙️ Cloned voice",
}

export default function Settings() {
  const theme = useTheme()
  const [assets] = useAssets([require("../assets/images/icon-64x64.png")])
  const [showDeleteLogsDialog, setShowDeleteLogsDialog] = useState(false)
  const appVersion = Application.nativeApplicationVersion
  const playOnPress = usePlayOnPress()
  const messageWindowLocation = useMessageWindowLocation()
  const labelLocation = useLabelLocation()
  const buttonView = useButtonView()
  const speechOptions = useSpeechOptions()
  const clearMessageOnPlay = useClearMessageOnPlay()
  const vocaliseLinkButtons = useVocaliseLinkButtons()
  const goHomeOnPress = useGoHomeOnPress()
  const showShareButton = useShowShareButton()
  const showBackspace = useShowBackspace()
  const tileSpacing = useTileSpacing()
  const preventExit = usePreventExit()
  const debounceTime = useDebounceTime()
  const backButton = useBackButton()
  const resizeImages = useResizeImages()
  const imageFormat = useImageFormat()
  const imageMaxLength = useImageMaxLength()
  const locales = useLocales()
  const shouldLog = useShouldLog()
  const logHistory = useHistory()
  const { actions, ...allPrefs } = useAllPrefs()
  const {
    togglePlayOnPress,
    setMessageWindowLocation,
    setLabelLocation,
    setButtonView,
    setSpeechOptions,
    toggleClearMessageOnPlay,
    toggleGoHomeOnPress,
    toggleShowShareButton,
    toggleShowBackspace,
    setTileSpacing,
    setPreventExit,
    setDebounceTime,
    setBackButton,
    importPrefs,
    toggleVocaliseLinkButtons,
    toggleResizeImages,
    setImageFormat,
    setImageMaxLength,
  } = usePrefsActions()
  const { toggleShouldLog, deleteLogs } = usePagesetActions()
  const [voices, setVoices] = useState<
    { value: string; label: string; langTag: string }[]
  >([])
  const speak = useSpeak()
  const router = useRouter()
  const clonedVoices = useClonedVoices()
  const { removeVoice } = useVoiceActions()
  const [voiceToDelete, setVoiceToDelete] = useState<StoredVoice>()

  const styles = StyleSheet.create({
    container: {
      width: MAX_WIDTH,
      maxWidth: "100%",
      padding: PADDING.xl,
      marginHorizontal: "auto",
    },
  })

  const selectedLanguage = () => {
    const voiceObject = voices.find((v) => v.value === speechOptions.voice)
    return voiceObject?.langTag || speechOptions.language
  }
  const introduceVoice = (voice: string | undefined) => {
    const voiceObject = voices.find((v) => v.value === voice)
    const language = voiceObject?.langTag || speechOptions.language
    speak(getVoicePreviewText(language), { voice: voiceObject?.value })
  }
  const introduceRate = () => speak(getRatePreviewText(selectedLanguage()))
  const introducePitch = () => speak("This is the pitch of my voice")

  useEffect(() => {
    ;(async () => {
      const deviceLangCodes = [
        ...new Set(locales.map((l) => l.languageCode)),
      ].filter((l) => l !== null)
      const engineLanguages =
        speechOptions.engine === "supertonic" ? supertonicLanguages
        : speechOptions.engine === "kokoro" ? kokoroLanguages
        : (
          speechOptions.engine === "reverb" || speechOptions.engine === "cloned"
        ) ?
          reverbLanguages
        : undefined
      let language = speechOptions.language
      if (
        engineLanguages &&
        (language === undefined ||
          !engineLanguages.some((l) => l.code === language))
      ) {
        const currentKokoroVoice =
          speechOptions.engine === "kokoro" ?
            kokoroVoices.find((v) => v.identifier === speechOptions.voice)
          : undefined
        const currentClonedVoice =
          speechOptions.engine === "cloned" ?
            clonedVoices.find((voice) => voice.id === speechOptions.voice)
          : undefined
        const deviceCandidates = locales
          .map((l) => l.languageTag)
          .filter((tag): tag is string => Boolean(tag))
          .flatMap((tag) => [tag.toLowerCase(), tagToCode(tag).toLowerCase()])
        const deviceLanguage = deviceCandidates
          .map((candidate) =>
            engineLanguages.find((l) => l.code.toLowerCase() === candidate),
          )
          .find((l) => l !== undefined)
        language =
          currentClonedVoice?.language ??
          currentKokoroVoice?.language ??
          deviceLanguage?.code ??
          engineLanguages.find((l) => l.code === "en")?.code ??
          engineLanguages.find((l) => l.code === "en-US")?.code ??
          engineLanguages[0]?.code ??
          "en"
        setSpeechOptions({ language })
      }
      const voiceOptions = await getVoiceOptions(
        speechOptions.engine,
        deviceLangCodes,
        language,
        clonedVoices,
      )
      setVoices(voiceOptions)

      if (
        speechOptions.voice === undefined ||
        voiceOptions.find((v) => v.value === speechOptions.voice) === undefined
      ) {
        const nextVoice = voiceOptions[0]?.value
        if (nextVoice !== speechOptions.voice) {
          setSpeechOptions({ voice: nextVoice })
        }
      }
    })()
  }, [
    locales,
    setSpeechOptions,
    speechOptions.engine,
    speechOptions.voice,
    speechOptions.language,
    clonedVoices,
  ])

  const handleImportPrefs = async () => {
    const prefs = await importPrefsFile()
    if (prefs) {
      importPrefs(prefs)
      return Toast.show({
        text1: "Preferences imported",
      })
    }
  }

  return (
    <>
      <ScrollView style={{ backgroundColor: theme.background }}>
        <View style={{ ...styles.container, paddingBottom: 200 }}>
          <SettingsHeader title="Speech" icon={Speech} />
          <SettingsItem
            title="Engine"
            description="Text-to-speech engine"
            type="select"
            value={speechOptions.engine}
            setValue={(engine) => {
              if (engine !== "device" && Platform.OS === "web") {
                return handleError("Unavailable on this platform")
              }
              if (engine === undefined) return
              setSpeechOptions({ engine: engine as SpeechEngine })
            }}
            items={speechEngines.map((value) => {
              return { label: speechEngineLabels[value], value }
            })}
          />
          {speechOptions.engine !== "device" && <TtsStatus />}
          {speechOptions.engine !== "device" && (
            <SettingsItem
              title="Language"
              description="Language of the text to speak"
              type="select"
              value={speechOptions.language}
              setValue={(language) => setSpeechOptions({ language })}
              items={(speechOptions.engine === "supertonic" ?
                supertonicLanguages
              : speechOptions.engine === "kokoro" ? kokoroLanguages
              : reverbLanguages
              ).map(({ code, name }) => ({ label: name, value: code }))}
            />
          )}
          {speechOptions.engine === "cloned" && (
            <SettingsItem
              title="Clone a voice"
              description="Record a short sample to create your own voice"
              type="button"
              label="Start"
              onPress={() => router.push("/clone-voice")}
            />
          )}
          {voices.length > 0 && (
            <>
              <SettingsItem
                title="Voice"
                description="The speaker's voice"
                type="select"
                value={speechOptions.voice}
                setValue={(voice) => setSpeechOptions({ voice })}
                items={
                  speechOptions.engine === "cloned" ?
                    voices.map((voice) => ({
                      ...voice,
                      onDelete: () => {
                        const stored = clonedVoices.find(
                          (clonedVoice) => clonedVoice.id === voice.value,
                        )
                        if (stored) setVoiceToDelete(stored)
                      },
                    }))
                  : voices
                }
                rightButton={
                  <PreviewButton
                    onPress={() => introduceVoice(speechOptions.voice)}
                  />
                }
              />
              <SettingsItem
                title="Rate"
                description="The rate of the speaker's speech"
                type="select"
                items={speechRateValues}
                value={speechOptions.rate.toFixed(1)}
                setValue={(value) =>
                  value && setSpeechOptions({ rate: parseFloat(value) })
                }
                rightButton={<PreviewButton onPress={() => introduceRate()} />}
              />
              {speechOptions.engine === "device" && (
                <SettingsItem
                  title="Pitch"
                  description="Pitch of the speaker's voice"
                  type="select"
                  items={speechPitchValues}
                  value={speechOptions.pitch.toFixed(1)}
                  setValue={(value) =>
                    value && setSpeechOptions({ pitch: parseFloat(value) })
                  }
                  rightButton={
                    <PreviewButton onPress={() => introducePitch()} />
                  }
                />
              )}
            </>
          )}
          <SettingsItem
            title="Speak on press"
            description="Speak every time a button is pressed"
            type="toggle"
            value={playOnPress}
            setValue={togglePlayOnPress}
            labels={["Off", "On"]}
          />
          <SettingsHeader title="Display" icon={Monitor} />
          <SettingsItem
            title="Button view"
            description="Choose what to display on the buttons"
            type="select"
            value={buttonView}
            setValue={(val) => setButtonView(val as ButtonViewOption)}
            items={buttonViewOptions.map((value) => {
              return { label: buttonViewLabels[value], value }
            })}
          />
          {buttonView === "both" && (
            <SettingsItem
              title="Text position"
              description="Choose whether the text appears above or below the symbol"
              type="toggle"
              value={labelLocation === "top"}
              setValue={(val) => setLabelLocation(val ? "top" : "bottom")}
              labels={["Below", "Above"]}
            />
          )}
          <SettingsItem
            title="Message window position"
            description="Choose where the message window appears"
            type="toggle"
            value={messageWindowLocation === "top"}
            setValue={(val) => setMessageWindowLocation(val ? "top" : "bottom")}
            labels={["Bottom", "Top"]}
          />
          <SettingsItem
            title="Show backspace"
            description="Display a button to remove last word"
            type="toggle"
            value={showBackspace}
            setValue={toggleShowBackspace}
          />
          <SettingsItem
            title="Show copy button"
            description="Display a button to copy to clipboard"
            type="toggle"
            value={showShareButton}
            setValue={toggleShowShareButton}
          />
          <SettingsItem
            title="Grid gap"
            description="Space between tiles in the grid"
            type="select"
            items={tileSpacingValues}
            value={tileSpacing.toFixed(0)}
            setValue={(value) => value && setTileSpacing(parseInt(value))}
          />
          <SettingsItem
            title="Backwards navigation"
            description="Which buttons to show"
            type="select"
            items={backButtonValues}
            value={backButton}
            setValue={(value) => setBackButton(value as BackButton)}
          />
          <SettingsHeader title="Interaction" icon={Hand} />
          <SettingsItem
            title="Vocalise link buttons"
            description="Speak when a link button is pressed"
            type="toggle"
            value={vocaliseLinkButtons}
            setValue={toggleVocaliseLinkButtons}
          />
          <SettingsItem
            title="Clear message on play"
            description="Clear the message once it has been played"
            type="toggle"
            value={clearMessageOnPlay}
            setValue={toggleClearMessageOnPlay}
          />
          <SettingsItem
            title="Go home on press"
            description="Go to the home page when a button is pressed"
            type="toggle"
            value={goHomeOnPress}
            setValue={toggleGoHomeOnPress}
          />
          <SettingsItem
            title="Prevent board exit"
            description="Avoid accidentally leaving the current board"
            type="select"
            items={preventExitValues}
            value={preventExit}
            setValue={(value) => setPreventExit(value as PreventExitOption)}
          />
          <SettingsItem
            title="Prevent double-taps"
            description="Ignore subsequent touches for a time"
            type="select"
            items={debounceValues}
            value={debounceTime?.toFixed(2)}
            setValue={(value) =>
              setDebounceTime(value ? parseFloat(value) : undefined)
            }
          />
          <SettingsHeader title="Images" icon={ImageIcon} />
          <SettingsItem
            title="Resize images"
            description="Resize imported or captured images"
            type="toggle"
            value={resizeImages}
            setValue={toggleResizeImages}
          />
          {resizeImages && (
            <>
              <SettingsItem
                title="Image format"
                description="Format used when resizing images"
                type="select"
                value={imageFormat}
                setValue={(val) => setImageFormat(val as ImageFormat)}
                items={imageFormats.map((value) => {
                  return { label: imageFormatLabels[value], value }
                })}
              />
              <SettingsItem
                title="Max length"
                description="Longest side after resizing"
                type="select"
                items={imageMaxLengthValues}
                value={imageMaxLength.toFixed(0)}
                setValue={(value) =>
                  value && setImageMaxLength(parseInt(value))
                }
              />
            </>
          )}
          <SettingsHeader title="Backup" icon={Save} />
          <SettingsItem
            title="Export preferences"
            description="Save user preferences to a file"
            type="button"
            label="Export prefs"
            onPress={() => saveObjectAs(allPrefs, `${appName}_prefs.json`)}
          />
          <SettingsItem
            title="Import preferences"
            description="Restore user preferences from a file"
            type="button"
            label="Import prefs"
            onPress={handleImportPrefs}
          />
          <SettingsHeader title="Logging" icon={History} />
          <SettingsItem
            title="Log events"
            description="Record a history of interactions"
            type="toggle"
            value={shouldLog}
            setValue={toggleShouldLog}
          />
          <SettingsItem
            title="Export logs"
            description="Download logs as an OBL file"
            type="button"
            label="Export logs"
            onPress={() => exportLogs(logHistory)}
          />
          <SettingsItem
            title="Delete logs"
            description="Remove entire logging history"
            type="button"
            label="Delete logs"
            onPress={() => setShowDeleteLogsDialog(true)}
          />
          <SettingsHeader title="About" icon={Info} />
          <View style={{ padding: PADDING.lg, display: "flex", gap: GAP.lg }}>
            <View
              style={{ display: "flex", flexDirection: "row", gap: GAP.lg }}
            >
              <Image
                source={assets?.at(0)}
                style={{ width: ICON_SIZE.xxl, height: ICON_SIZE.xxl }}
              />
              <View>
                <Text
                  style={{ fontSize: FONT_SIZE.xxl, marginBottom: PADDING.sm }}
                >
                  FreeAAC
                </Text>
                {appVersion && <Text>Version {appVersion}</Text>}
              </View>
            </View>
            <LinkButton
              href="https://github.com/sonicbaume/FreeAAC"
              title="Visit project page"
              icon={GithubIcon as LucideIcon}
            />
            <LinkButton
              href="https://github.com/sonicbaume/FreeAAC/issues/new?type=bug"
              title="Report an issue"
              icon={Bug}
            />
            <LinkButton
              href="https://github.com/sonicbaume/FreeAAC/issues/new?type=feature"
              title="Suggest a feature"
              icon={Lightbulb}
            />
            <LinkButton href="/privacy" title="Privacy policy" icon={Shield} />
            <Link
              href="https://sonic.bau.me"
              style={{
                textAlign: "center",
                marginTop: PADDING.xl,
                color: theme.onSurfaceVariant,
              }}
            >
              © Sonic Baume LTD 2026
            </Link>
            <Text
              style={{ textAlign: "center", color: theme.onSurfaceVariant }}
            >
              Released under AGPL v3
            </Text>
          </View>
        </View>
      </ScrollView>
      <DialogConfirm
        message="Are you sure you want to delete your entire log history?"
        visible={showDeleteLogsDialog}
        onCancel={() => setShowDeleteLogsDialog(false)}
        onConfirm={() => {
          deleteLogs()
          setShowDeleteLogsDialog(false)
        }}
      />
      <DialogConfirm
        message={`Are you sure you want to delete "${voiceToDelete?.name ?? ""}"?`}
        visible={voiceToDelete !== undefined}
        onCancel={() => setVoiceToDelete(undefined)}
        onConfirm={() => {
          if (!voiceToDelete) return
          const remaining = clonedVoices.filter(
            (voice) => voice.id !== voiceToDelete.id,
          )
          removeVoice(voiceToDelete.id)
          if (speechOptions.voice === voiceToDelete.id) {
            setSpeechOptions({ voice: remaining[0]?.id })
          }
          setVoiceToDelete(undefined)
        }}
      />
    </>
  )
}
