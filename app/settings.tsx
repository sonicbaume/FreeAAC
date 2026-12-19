import * as Application from "expo-application"
import { useAssets } from "expo-asset"
import { Image } from "expo-image"
import { useLocales } from "expo-localization"
import { Link, useRouter } from "expo-router"
import { getAvailableVoicesAsync } from "expo-speech"
import {
  Hand,
  History,
  Image as ImageIcon,
  Info,
  Languages,
  LifeBuoy,
  LucideIcon,
  Monitor,
  Save,
  Shield,
  Speech,
} from "lucide-react-native"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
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
  useLanguage,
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
  feedbackUrl,
  imageMaxLengthValues,
  preventExitValues,
  speechPitchValues,
  speechRateValues,
  tileSpacingValues,
} from "../utils/consts"
import { handleError } from "../utils/error"
import { exportLogs, importPrefsFile } from "../utils/file"
import i18n, { getDeviceLanguage, supportedLanguages } from "../utils/i18n"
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
    supertonic:
      Platform.OS === "web" ?
        t("settings.engine.supertonicWeb")
      : t("settings.engine.supertonic"),
    kokoro:
      Platform.OS === "web" ?
        t("settings.engine.kokoroWeb")
      : t("settings.engine.kokoro"),
    reverb:
      Platform.OS === "web" ?
        t("settings.engine.reverbWeb")
      : t("settings.engine.reverb"),
    cloned:
      Platform.OS === "web" ?
        t("settings.engine.clonedWeb")
      : t("settings.engine.cloned"),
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
  const locales = useLocales()
  const language = useLanguage()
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
  const introducePitch = () => speak(t("settings.pitch.preview"))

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
              void i18n.changeLanguage(value ?? getDeviceLanguage())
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
              if (engine !== "device" && Platform.OS === "web") {
                return handleError(t("errors.unavailableOnPlatform"))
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
              title={t("settings.ttsLanguage.title")}
              description={t("settings.ttsLanguage.description")}
              type="select"
              value={speechOptions.language}
              setValue={(language) => setSpeechOptions({ language })}
              items={(speechOptions.engine === "supertonic" ?
                supertonicLanguages
              : speechOptions.engine === "kokoro" ? kokoroLanguages
              : reverbLanguages
              ).map(({ code, name }) => ({
                label: t(`tts.languages.${code}`, { defaultValue: name }),
                value: code,
              }))}
            />
          )}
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
          <SettingsHeader title={t("settings.display")} icon={Monitor} />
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
            items={preventExitValues.map(({ value, labelKey, labelParams }) => ({
              value,
              label: labelParams ? t(labelKey, labelParams) : t(labelKey),
            }))}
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
          <SettingsHeader title={t("settings.images")} icon={ImageIcon} />
          <SettingsItem
            title={t("settings.resizeImages.title")}
            description={t("settings.resizeImages.description")}
            type="toggle"
            value={resizeImages}
            setValue={toggleResizeImages}
          />
          {resizeImages && (
            <>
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
            </>
          )}
          <SettingsHeader title={t("settings.backup")} icon={Save} />
          <SettingsItem
            title={t("settings.exportPrefs.title")}
            description={t("settings.exportPrefs.description")}
            type="button"
            label={t("settings.exportPrefs.label")}
            onPress={() => saveObjectAs(allPrefs, `${appName}_prefs.json`)}
          />
          <SettingsItem
            title={t("settings.importPrefs.title")}
            description={t("settings.importPrefs.description")}
            type="button"
            label={t("settings.importPrefs.label")}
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
            label={t("settings.exportLogs.label")}
            onPress={() => exportLogs(logHistory)}
          />
          <SettingsItem
            title={t("settings.deleteLogs.title")}
            description={t("settings.deleteLogs.description")}
            type="button"
            label={t("settings.deleteLogs.label")}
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
              href="/privacy"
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
        message={t("settings.deleteVoiceConfirm", {
          name: voiceToDelete?.name ?? "",
        })}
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
    </View>
  )
}
