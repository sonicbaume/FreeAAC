import { useTranslation } from "react-i18next"
import { Modal, StyleSheet, View } from "react-native"
import {
  FONT_SIZE,
  GAP,
  MAX_WIDTH,
  PADDING,
  RADIUS,
  useTheme,
} from "../utils/theme"
import { Button, Text } from "./Styled"

export default function DialogConfirm({
  onConfirm,
  onCancel,
  visible,
  message,
  cancelLabel,
  confirmLabel,
  confirmVariant = "destructive",
}: {
  onConfirm: () => void
  onCancel: () => void
  visible: boolean
  message?: string
  cancelLabel?: string
  confirmLabel?: string
  confirmVariant?: "destructive" | "primary"
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const dialogMessage = message ?? t("boards.deleteConfirmGeneric")
  const cancelText = cancelLabel ?? t("common.cancel")
  const confirmText = confirmLabel ?? t("common.delete")
  return (
    <Modal
      visible={visible}
      onRequestClose={onCancel}
      transparent
      animationType="fade"
    >
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }}>
        <View
          style={{ ...styles.modal, backgroundColor: theme.surfaceContainer }}
        >
          <Text
            style={{
              fontSize: FONT_SIZE.md,
              textAlign: "center",
              paddingVertical: PADDING.lg,
            }}
          >
            {dialogMessage}
          </Text>
          <View style={{ display: "flex", flexDirection: "row", gap: GAP.lg }}>
            <Button variant="ghost" onPress={onCancel} style={{ flex: 1 }}>
              <Text>{cancelText}</Text>
            </Button>
            <Button
              variant={confirmVariant}
              onPress={onConfirm}
              style={{ flex: 1 }}
            >
              <Text
                style={{
                  color:
                    confirmVariant === "destructive" ?
                      theme.onError
                    : theme.onPrimary,
                }}
              >
                {confirmText}
              </Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  modal: {
    display: "flex",
    width: "90%",
    maxWidth: MAX_WIDTH,
    margin: "auto",
    padding: PADDING.xxl,
    borderRadius: RADIUS.lg,
    gap: GAP.lg,
  },
})
