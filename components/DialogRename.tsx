import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Modal, StyleSheet, TextInput, View } from "react-native"
import {
  FONT_SIZE,
  GAP,
  MAX_WIDTH,
  PADDING,
  RADIUS,
  useTheme,
} from "../utils/theme"
import { Button, Text } from "./Styled"

export default function DialogRename({
  initialText,
  onConfirm,
  onCancel,
  visible,
  message,
  cancelLabel,
  confirmLabel,
}: {
  initialText?: string
  onConfirm: (name: string | undefined) => void
  onCancel: () => void
  visible: boolean
  message?: string
  cancelLabel?: string
  confirmLabel?: string
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const dialogMessage = message ?? t("dialogs.renamePrompt")
  const cancelText = cancelLabel ?? t("common.cancel")
  const confirmText = confirmLabel ?? t("common.rename")
  const [text, setText] = useState(initialText)
  const [prevInitialText, setPrevInitialText] = useState(initialText)
  if (initialText !== prevInitialText) {
    setPrevInitialText(initialText)
    setText(initialText)
  }
  const cancel = () => {
    setText(initialText)
    onCancel()
  }
  const handleRename = () => {
    if (text === initialText) cancel()
    else onConfirm(text)
  }
  return (
    <Modal
      visible={visible}
      onRequestClose={cancel}
      transparent
      animationType="fade"
    >
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }}>
        <View
          style={{ ...styles.modal, backgroundColor: theme.surfaceContainer }}
        >
          <Text style={{ fontSize: FONT_SIZE.md, textAlign: "center" }}>
            {dialogMessage}
          </Text>
          <TextInput
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.outline,
              borderRadius: RADIUS.md,
              borderWidth: 1,
              padding: PADDING.lg,
              color: theme.onSurface,
            }}
            value={text}
            onChangeText={setText}
          />
          <View style={{ display: "flex", flexDirection: "row", gap: GAP.lg }}>
            <Button variant="ghost" onPress={cancel} style={{ flex: 1 }}>
              <Text>{cancelText}</Text>
            </Button>
            <Button
              variant="secondary"
              onPress={handleRename}
              style={{ flex: 1 }}
            >
              <Text style={{ color: theme.onSecondary }}>{confirmText}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  modal: {
    width: "90%",
    maxWidth: MAX_WIDTH,
    margin: "auto",
    padding: PADDING.xxl,
    borderRadius: RADIUS.lg,
    gap: GAP.lg,
  },
})
