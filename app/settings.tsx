import * as Application from "expo-application"
import { useAssets } from "expo-asset"
import * as Device from "expo-device"
import { Image } from "expo-image"
import { getLocales } from "expo-localization"
import { Link, useRouter } from "expo-router"
import { getAvailableVoicesAsync } from "expo-speech"
import {
  Hand,
  History,
  Info,
  Languages,
  LifeBuoy,
  LucideIcon,
  Monitor,
  Save,
  Shapes,
  Shield,
  Speech,
} from "lucide-react-native"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { ScrollView, StyleSheet, View } from "react-native"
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
  SymbolGender,
  symbolGenders,
  SymbolStyle,
  symbolStyles,
  useAllPrefs,
  useBackButton,
  useButtonView,
  useColorModePreference,
  useClearMessageOnPlay,
  useDebounceTime,
  useGoHomeOnPress,
  useImageFormat,
  useImageMaxLength,
  useLabelLocation,
  useLanguage,
  useMessageWindowLocation,
  usePlayOnPress,
  usePrefsActions,
  usePreventExit,
  useResizeImages,
  useShowBackspace,
  useShowShareButton,
  useSpeechOptions,
  useSymbolAdult,
  useSymbolGender,
  useSymbolStyle,
  useThemePreference,
  useTileSpacing,
  useVocaliseLinkButtons,
} from "../stores/prefs"
import { useClonedVoices, useVoiceActions } from "../stores/voices"
import {
  appName,
  BackButton,
  backButtonValues,
  debounceValues,
  feedbackUrl,
  imageMaxLengthValues,
  minNeuralTtsDeviceYearClass,
  preventExitValues,
  privacyUrl,
  speechPitchValues,
  speechRateValues,
  tileSpacingValues,
} from "../utils/consts"
import { exportLogs, importPrefsFile } from "../utils/file"
import { getDeviceLanguage, supportedLanguages } from "../utils/i18n"
import { saveObjectAs } from "../utils/io"
import {
  type ColorMode,
  FONT_SIZE,
  GAP,
  ICON_SIZE,
  MAX_WIDTH,
  PADDING,
  themeIds,
  type ThemeId,
  useTheme,
} from "../utils/theme"
import {
  getAvailableEngines,
  getModelVoices,
  getTtsModelDownloadSizeMB,
  isTtsModelDownloaded,
} from "../utils/tts"
import { getRatePreviewText, getVoicePreviewText } from "../utils/ttsLabels"
import type { StoredVoice } from "../utils/voice"

const tagToCode = (langTag: string) => langTag.split(/[-_]+/)[0]

export const getVoiceOptions = async (
  engine: SpeechEngine,
  language?: string,
  clonedVoices: StoredVoice[] = [],
) => {
  const targetLanguages =
    language ? [tagToCode(language).toLowerCase()]
    : engine === "device" ?
      getLocales()
        .flatMap((locale) => [locale.languageTag, locale.languageCode])
        .filter((tag): tag is string => Boolean(tag))
        .map((tag) => tagToCode(tag).toLowerCase())
    : []

  if (engine === "cloned") {
    return clonedVoices
      .filter(
        (voice) =>
          targetLanguages.length === 0 ||
          targetLanguages.includes(tagToCode(voice.language).toLowerCase()),
      )
      .map((voice) => ({
        value: voice.id,
        label: voice.name,
        langTag: voice.language,
      }))
  }

  const voices = (
    engine === "device" ?
      await getAvailableVoicesAsync()
    : getModelVoices(engine)).map((v) => ({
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

  const matchingVoices = voices.filter(
    (v) =>
      targetLanguages.length === 0 ||
      targetLanguages.includes(tagToCode(v.language).toLowerCase()),
  )
  return (matchingVoices.length > 0 ? matchingVoices : voices).map(toOption)
}

const imageFormatLabels: Record<ImageFormat, string> = {
  webp: "WebP",
  jpeg: "JPEG",
  png: "PNG",
}

export default function Settings() {
  const theme = useTheme()
  const { t } = useTranslation()
  const buttonViewLabels: Record<ButtonViewOption, string> = {
    both: t("settings.buttonView.both"),
    symbol: t("settings.buttonView.symbol"),
    text: t("settings.buttonView.text"),
  }
  const speechEngineLabels: Record<SpeechEngine, string> = {
    device: t("settings.engine.device"),
    supertonic: t("settings.engine.supertonic"),
    kokoro: t("settings.engine.kokoro"),
    reverb: t("settings.engine.reverb"),
    cloned: t("settings.engine.cloned"),
  }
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
  const language = useLanguage()
  const themePreference = useThemePreference()
  const colorModePreference = useColorModePreference()
  const symbolStyle = useSymbolStyle()
  const symbolGender = useSymbolGender()
  const symbolAdult = useSymbolAdult()
  const ttsLanguage = language ?? getDeviceLanguage()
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
    setLanguage,
    setTheme,
    setColorMode,
    setSymbolStyle,
    setSymbolGender,
    toggleSymbolAdult,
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
  const [pendingEngine, setPendingEngine] = useState<{
    engine: SpeechEngine
    step: "lowPowerWarning" | "downloadConfirmation"
  }>()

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
    return voiceObject?.langTag || ttsLanguage
  }
  const introduceVoice = (voice: string | undefined) => {
    const voiceObject = voices.find((v) => v.value === voice)
    const language = voiceObject?.langTag || ttsLanguage
    speak(getVoicePreviewText(language), { voice: voiceObject?.value })
  }
  const introduceRate = () => speak(getRatePreviewText(selectedLanguage()))
  const introducePitch = () => speak(t("settings.pitch.preview"))

  useEffect(() => {
    ;(async () => {
      const voiceOptions = await getVoiceOptions(
        speechOptions.engine,
        speechOptions.engine === "device" ? language : ttsLanguage,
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
    setSpeechOptions,
    speechOptions.engine,
    speechOptions.voice,
    clonedVoices,
    language,
    ttsLanguage,
  ])

  const closeEngineDialog = () => setPendingEngine(undefined)

  const promptDownloadIfNeeded = async (engine: SpeechEngine) => {
    const downloaded = await isTtsModelDownloaded(
      { ...speechOptions, engine },
      ttsLanguage,
    )
    if (downloaded) {
      setSpeechOptions({ engine })
      return
    }
    setPendingEngine({ engine, step: "downloadConfirmation" })
  }

  const selectSpeechEngine = (engine: SpeechEngine) => {
    if (engine === speechOptions.engine) return
    if (engine === "device") {
      setSpeechOptions({ engine })
      return
    }
    if (
      Device.deviceYearClass !== null &&
      Device.deviceYearClass < minNeuralTtsDeviceYearClass
    ) {
      setPendingEngine({ engine, step: "lowPowerWarning" })
      return
    }
    void promptDownloadIfNeeded(engine)
  }

  const continueFromLowPowerWarning = () => {
    const engine = pendingEngine?.engine
    if (!engine) return
    closeEngineDialog()
    void promptDownloadIfNeeded(engine)
  }

  const confirmEngineDownload = () => {
    if (!pendingEngine) return
    setSpeechOptions({ engine: pendingEngine.engine })
    closeEngineDialog()
  }

  const handleImportPrefs = async () => {
    const prefs = await importPrefsFile()
    if (prefs) {
      importPrefs(prefs)
      return Toast.show({
        text1: t("settings.prefsImported"),
      })
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ backgroundColor: theme.background, flex: 1 }}>
        <View style={{ ...styles.container, paddingBottom: 200 }}>
          <SettingsHeader
            title={t("settings.language.header")}
            icon={Languages}
          />
          <SettingsItem
            title={t("settings.language.title")}
            description={t("settings.language.description")}
            type="select"
            value={language}
            setValue={(value) => {
              setLanguage(value)
              const nextLanguage = value ?? getDeviceLanguage()
              if (
                getAvailableEngines([speechOptions.engine], nextLanguage)
                  .length === 0
              ) {
                setSpeechOptions({ engine: "device" })
              }
            }}
            items={[
              { value: undefined, label: t("settings.language.system") },
              ...supportedLanguages.map(({ code, label }) => ({
                value: code,
                label,
              })),
            ]}
          />
          <SettingsHeader title={t("settings.speech")} icon={Speech} />
          <SettingsItem
            title={t("settings.engine.title")}
            description={t("settings.engine.description")}
            type="select"
            value={speechOptions.engine}
            setValue={(engine) => {
              if (engine === undefined) return
              selectSpeechEngine(engine as SpeechEngine)
            }}
            items={getAvailableEngines(speechEngines, ttsLanguage).map(
              (value) => {
                return { label: speechEngineLabels[value], value }
              },
            )}
          />
          {speechOptions.engine !== "device" && <TtsStatus />}
          {speechOptions.engine === "cloned" && (
            <SettingsItem
              title={t("settings.cloneVoice.title")}
              description={t("settings.cloneVoice.description")}
              type="button"
              label={t("settings.cloneVoice.start")}
              onPress={() => router.push("/clone-voice")}
            />
          )}
          {voices.length > 0 && (
            <>
              <SettingsItem
                title={t("settings.voice.title")}
                description={t("settings.voice.description")}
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
                title={t("settings.rate.title")}
                description={t("settings.rate.description")}
                type="select"
                items={speechRateValues.map(({ value, labelKey }) => ({
                  value,
                  label: t(labelKey),
                }))}
                value={speechOptions.rate.toFixed(1)}
                setValue={(value) =>
                  value && setSpeechOptions({ rate: parseFloat(value) })
                }
                rightButton={<PreviewButton onPress={() => introduceRate()} />}
              />
              {speechOptions.engine === "device" && (
                <SettingsItem
                  title={t("settings.pitch.title")}
                  description={t("settings.pitch.description")}
                  type="select"
                  items={speechPitchValues.map(({ value, labelKey }) => ({
                    value,
                    label: t(labelKey),
                  }))}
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
            title={t("settings.speakOnPress.title")}
            description={t("settings.speakOnPress.description")}
            type="toggle"
            value={playOnPress}
            setValue={togglePlayOnPress}
            labels={[t("settings.labels.off"), t("settings.labels.on")]}
          />
          <SettingsHeader title={t("settings.symbols")} icon={Shapes} />
          <SettingsItem
            title={t("settings.symbolSearch.style.title")}
            description={t("settings.symbolSearch.style.description")}
            type="select"
            value={symbolStyle}
            setValue={(value) => value && setSymbolStyle(value as SymbolStyle)}
            items={symbolStyles.map((value) => ({
              value,
              label: t(`options.symbolStyle.${value}`),
            }))}
          />
          <SettingsItem
            title={t("settings.symbolSearch.gender.title")}
            description={t("settings.symbolSearch.gender.description")}
            type="select"
            value={symbolGender}
            setValue={(value) =>
              value && setSymbolGender(value as SymbolGender)
            }
            items={symbolGenders.map((value) => ({
              value,
              label: t(`options.symbolGender.${value}`),
            }))}
          />
          <SettingsItem
            title={t("settings.symbolSearch.adult.title")}
            description={t("settings.symbolSearch.adult.description")}
            type="toggle"
            value={symbolAdult}
            setValue={toggleSymbolAdult}
            labels={[t("settings.labels.off"), t("settings.labels.on")]}
          />
          <SettingsItem
            title={t("settings.resizeImages.title")}
            description={t("settings.resizeImages.description")}
            type="toggle"
            value={resizeImages}
            setValue={toggleResizeImages}
          />
          {resizeImages && (
            <View style={{ marginLeft: PADDING.lg }}>
              <SettingsItem
                title={t("settings.imageFormat.title")}
                description={t("settings.imageFormat.description")}
                type="select"
                value={imageFormat}
                setValue={(val) => setImageFormat(val as ImageFormat)}
                items={imageFormats.map((value) => {
                  return { label: imageFormatLabels[value], value }
                })}
              />
              <SettingsItem
                title={t("settings.imageMaxLength.title")}
                description={t("settings.imageMaxLength.description")}
                type="select"
                items={imageMaxLengthValues}
                value={imageMaxLength.toFixed(0)}
                setValue={(value) =>
                  value && setImageMaxLength(parseInt(value))
                }
              />
            </View>
          )}
          <SettingsHeader title={t("settings.display")} icon={Monitor} />
          <SettingsItem
            title={t("settings.theme.title")}
            description={t("settings.theme.description")}
            type="select"
            value={themePreference}
            setValue={(value) => setTheme(value as ThemeId)}
            items={themeIds.map((id) => ({
              value: id,
              label: t(`settings.theme.options.${id}`),
            }))}
          />
          <SettingsItem
            title={t("settings.colorMode.title")}
            description={t("settings.colorMode.description")}
            type="select"
            value={colorModePreference ?? "system"}
            setValue={(value) =>
              setColorMode(
                value === "system" ? undefined : (value as ColorMode),
              )
            }
            items={[
              { value: "system", label: t("settings.colorMode.system") },
              { value: "light", label: t("settings.colorMode.light") },
              { value: "dark", label: t("settings.colorMode.dark") },
            ]}
          />
          <SettingsItem
            title={t("settings.buttonView.title")}
            description={t("settings.buttonView.description")}
            type="select"
            value={buttonView}
            setValue={(val) => setButtonView(val as ButtonViewOption)}
            items={buttonViewOptions.map((value) => {
              return { label: buttonViewLabels[value], value }
            })}
          />
          {buttonView === "both" && (
            <SettingsItem
              title={t("settings.textPosition.title")}
              description={t("settings.textPosition.description")}
              type="toggle"
              value={labelLocation === "top"}
              setValue={(val) => setLabelLocation(val ? "top" : "bottom")}
              labels={[t("settings.labels.below"), t("settings.labels.above")]}
            />
          )}
          <SettingsItem
            title={t("settings.messageWindowPosition.title")}
            description={t("settings.messageWindowPosition.description")}
            type="toggle"
            value={messageWindowLocation === "top"}
            setValue={(val) => setMessageWindowLocation(val ? "top" : "bottom")}
            labels={[t("settings.labels.bottom"), t("settings.labels.top")]}
          />
          <SettingsItem
            title={t("settings.showBackspace.title")}
            description={t("settings.showBackspace.description")}
            type="toggle"
            value={showBackspace}
            setValue={toggleShowBackspace}
          />
          <SettingsItem
            title={t("settings.showCopy.title")}
            description={t("settings.showCopy.description")}
            type="toggle"
            value={showShareButton}
            setValue={toggleShowShareButton}
          />
          <SettingsItem
            title={t("settings.gridGap.title")}
            description={t("settings.gridGap.description")}
            type="select"
            items={tileSpacingValues.map(({ value, labelKey }) => ({
              value,
              label: t(labelKey),
            }))}
            value={tileSpacing.toFixed(0)}
            setValue={(value) => value && setTileSpacing(parseInt(value))}
          />
          <SettingsItem
            title={t("settings.backNavigation.title")}
            description={t("settings.backNavigation.description")}
            type="select"
            items={backButtonValues.map(({ value, labelKey }) => ({
              value,
              label: t(labelKey),
            }))}
            value={backButton}
            setValue={(value) => setBackButton(value as BackButton)}
          />
          <SettingsHeader title={t("settings.interaction")} icon={Hand} />
          <SettingsItem
            title={t("settings.vocaliseLinks.title")}
            description={t("settings.vocaliseLinks.description")}
            type="toggle"
            value={vocaliseLinkButtons}
            setValue={toggleVocaliseLinkButtons}
          />
          <SettingsItem
            title={t("settings.clearMessageOnPlay.title")}
            description={t("settings.clearMessageOnPlay.description")}
            type="toggle"
            value={clearMessageOnPlay}
            setValue={toggleClearMessageOnPlay}
          />
          <SettingsItem
            title={t("settings.goHomeOnPress.title")}
            description={t("settings.goHomeOnPress.description")}
            type="toggle"
            value={goHomeOnPress}
            setValue={toggleGoHomeOnPress}
          />
          <SettingsItem
            title={t("settings.preventExit.title")}
            description={t("settings.preventExit.description")}
            type="select"
            items={preventExitValues.map(
              ({ value, labelKey, labelParams }) => ({
                value,
                label: labelParams ? t(labelKey, labelParams) : t(labelKey),
              }),
            )}
            value={preventExit}
            setValue={(value) => setPreventExit(value as PreventExitOption)}
          />
          <SettingsItem
            title={t("settings.debounce.title")}
            description={t("settings.debounce.description")}
            type="select"
            items={debounceValues.map(({ value, labelKey }) => ({
              value,
              label: t(labelKey),
            }))}
            value={debounceTime?.toFixed(2)}
            setValue={(value) =>
              setDebounceTime(value ? parseFloat(value) : undefined)
            }
          />
          <SettingsHeader title={t("settings.backup")} icon={Save} />
          <SettingsItem
            title={t("settings.exportPrefs.title")}
            description={t("settings.exportPrefs.description")}
            type="button"
            label={t("common.export")}
            onPress={() => saveObjectAs(allPrefs, `${appName}_prefs.json`)}
          />
          <SettingsItem
            title={t("settings.importPrefs.title")}
            description={t("settings.importPrefs.description")}
            type="button"
            label={t("common.import")}
            onPress={handleImportPrefs}
          />
          <SettingsHeader title={t("settings.logging")} icon={History} />
          <SettingsItem
            title={t("settings.logEvents.title")}
            description={t("settings.logEvents.description")}
            type="toggle"
            value={shouldLog}
            setValue={toggleShouldLog}
          />
          <SettingsItem
            title={t("settings.exportLogs.title")}
            description={t("settings.exportLogs.description")}
            type="button"
            label={t("common.export")}
            onPress={() => exportLogs(logHistory)}
          />
          <SettingsItem
            title={t("settings.deleteLogs.title")}
            description={t("settings.deleteLogs.description")}
            type="button"
            label={t("common.delete")}
            onPress={() => setShowDeleteLogsDialog(true)}
          />
          <SettingsHeader title={t("settings.about")} icon={Info} />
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
                  {t("app.name")}
                </Text>
                {appVersion && (
                  <Text>{t("settings.version", { version: appVersion })}</Text>
                )}
              </View>
            </View>
            <LinkButton
              href="https://github.com/sonicbaume/FreeAAC"
              title={t("settings.visitProject")}
              icon={GithubIcon as LucideIcon}
            />
            <LinkButton
              href={feedbackUrl}
              title={t("settings.feedbackSupport")}
              icon={LifeBuoy}
            />
            <LinkButton
              href={privacyUrl}
              title={t("settings.privacyPolicy")}
              icon={Shield}
            />
            <Link
              href="https://sonic.bau.me"
              style={{
                textAlign: "center",
                marginTop: PADDING.xl,
                color: theme.onSurfaceVariant,
              }}
            >
              {t("settings.copyright")}
            </Link>
            <Text
              style={{ textAlign: "center", color: theme.onSurfaceVariant }}
            >
              {t("settings.license")}
            </Text>
          </View>
        </View>
      </ScrollView>
      <DialogConfirm
        message={t("settings.deleteLogs.confirm")}
        visible={showDeleteLogsDialog}
        onCancel={() => setShowDeleteLogsDialog(false)}
        onConfirm={() => {
          deleteLogs()
          setShowDeleteLogsDialog(false)
        }}
      />
      <DialogConfirm
        message={t("settings.engine.lowPowerWarning")}
        visible={pendingEngine?.step === "lowPowerWarning"}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.continue")}
        confirmVariant="primary"
        onCancel={closeEngineDialog}
        onConfirm={continueFromLowPowerWarning}
      />
      <DialogConfirm
        message={t("settings.engine.downloadPrompt", {
          size:
            pendingEngine ?
              (getTtsModelDownloadSizeMB(pendingEngine.engine) ?? 0)
            : 0,
        })}
        visible={pendingEngine?.step === "downloadConfirmation"}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("common.continue")}
        confirmVariant="primary"
        onCancel={closeEngineDialog}
        onConfirm={confirmEngineDownload}
      />
      <DialogConfirm
        message={t("settings.deleteVoiceConfirm", {
          name: voiceToDelete?.name ?? "",
        })}
        visible={voiceToDelete !== undefined}
        onCancel={() => setVoiceToDelete(undefined)}
        onConfirm={() => {
          if (!voiceToDelete) return
          const remaining = voices.filter(
            (voice) => voice.value !== voiceToDelete.id,
          )
          removeVoice(voiceToDelete.id)
          if (speechOptions.voice === voiceToDelete.id) {
            setSpeechOptions({ voice: remaining[0]?.value })
          }
          setVoiceToDelete(undefined)
        }}
      />
    </View>
  )
}
