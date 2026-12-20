import { TrueSheet } from "@lodev09/react-native-true-sheet"
import { useLocalSearchParams, useRouter } from "expo-router"
import {
  Copy,
  Forward,
  Fullscreen,
  Keyboard,
  Pencil,
  Settings,
} from "lucide-react-native"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Platform } from "react-native"
import { useSpeak } from "../AudioProvider"
import { usePagesetActions } from "../../stores/boards"
import { usePlayOnPress } from "../../stores/prefs"
import { generateNewButton } from "../../utils/boards"
import { ICON_SIZE, PADDING, useTheme } from "../../utils/theme"
import DialogRename from "../DialogRename"
import SheetItem from "../SheetItem"

export default function PageOptions({
  ref,
  copyMessage,
  openPageNav,
}: {
  ref: React.RefObject<TrueSheet | null>
  copyMessage?: () => void
  openPageNav: () => void
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { boardId, pageId } = useLocalSearchParams()
  const [showCustomWordDialog, setShowCustomWordDialog] = useState(false)
  const { push } = useRouter()
  const { toggleEditMode, addCustomMessage, addMessageButton, logEvent } =
    usePagesetActions()
  const playOnPress = usePlayOnPress()
  const speak = useSpeak()

  const requestFullscreen = () => {
    if (Platform.OS !== "web") return
    const element = document.documentElement
    if (element.requestFullscreen) element.requestFullscreen()
    ref.current?.dismiss()
  }

  const addCustomWord = (word: string | undefined) => {
    if (pageId && word) {
      const button = generateNewButton(pageId as string)
      button.label = word
      button.message = word
      addCustomMessage(button.id, button.message)
      addMessageButton(button)
      if (playOnPress) speak(word)
      logEvent(
        {
          type: "button",
          button,
          spoken: playOnPress,
        },
        pageId as string,
        boardId as string,
      )
    }
    setShowCustomWordDialog(false)
  }

  return (
    <>
      <TrueSheet
        ref={ref}
        detents={["auto"]}
        backgroundColor={theme.surfaceContainer}
        style={{ padding: PADDING.xl }}
      >
        <SheetItem
          label={t("pageOptions.typeWord")}
          icon={<Keyboard size={ICON_SIZE.lg} color={theme.onSurface} />}
          onPress={() => {
            if (!pageId) return console.error("Could not find pageId")
            setShowCustomWordDialog(true)
            ref.current?.dismiss()
          }}
        />
        {copyMessage && (
          <SheetItem
            label={t("pageOptions.copyToClipboard")}
            icon={<Copy size={ICON_SIZE.lg} color={theme.onSurface} />}
            onPress={() => {
              copyMessage()
              ref.current?.dismiss()
            }}
          />
        )}
        <SheetItem
          label={t("pageOptions.jumpToPage")}
          icon={<Forward size={ICON_SIZE.lg} color={theme.onSurface} />}
          onPress={() => {
            openPageNav()
            ref.current?.dismiss()
          }}
        />
        {Platform.OS === "web" && (
          <SheetItem
            label={t("pageOptions.fullScreen")}
            icon={<Fullscreen size={ICON_SIZE.lg} color={theme.onSurface} />}
            onPress={requestFullscreen}
          />
        )}
        <SheetItem
          label={t("pageOptions.editBoard")}
          icon={<Pencil size={ICON_SIZE.lg} color={theme.onSurface} />}
          onPress={() => {
            toggleEditMode()
            ref.current?.dismiss()
          }}
        />
        <SheetItem
          label={t("pageOptions.settings")}
          icon={<Settings size={ICON_SIZE.lg} color={theme.onSurface} />}
          onPress={() => {
            ref.current?.dismiss()
            push("/settings")
          }}
        />
      </TrueSheet>
      <DialogRename
        visible={showCustomWordDialog}
        onCancel={() => setShowCustomWordDialog(false)}
        onConfirm={addCustomWord}
        message={t("pageOptions.typeWordPrompt")}
        confirmLabel={t("common.add")}
      />
    </>
  )
}
