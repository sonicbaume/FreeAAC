import { FONT_SIZE, GAP, ICON_SIZE, PADDING, useTheme } from "@/utils/theme"
import { CheckCircleIcon, CircleAlert } from "lucide-react-native"
import { useTranslation } from "react-i18next"
import { ActivityIndicator, StyleSheet, View } from "react-native"
import { useTtsStatus } from "../AudioProvider"
import { Text } from "../Styled"

export default function TtsStatus() {
  const theme = useTheme()
  const { t } = useTranslation()
  const { isReady, downloadProgress, error } = useTtsStatus()
  let statusText = t("ttsStatus.ready")
  let statusIcon = (
    <CheckCircleIcon size={ICON_SIZE.md} color={theme.onSurface} />
  )
  if (error) {
    statusText = t("ttsStatus.error", { error: error.message })
    statusIcon = <CircleAlert size={ICON_SIZE.md} color={theme.error} />
  } else if (!isReady) {
    statusIcon = <ActivityIndicator size="small" color={theme.onSurface} />
    if (downloadProgress > 0 && downloadProgress < 1) {
      statusText = t("ttsStatus.downloading", {
        percent: (downloadProgress * 100).toFixed(0),
      })
    } else {
      statusText = t("ttsStatus.loading")
    }
  }
  return (
    <View style={styles.container}>
      <Text style={{ fontSize: FONT_SIZE.md }}>{t("ttsStatus.status")}</Text>
      <View style={styles.statusContainer}>
        <Text
          style={{
            fontSize: FONT_SIZE.md,
            flexShrink: 1,
            textAlign: "right",
          }}
        >
          {statusText}
        </Text>
        {statusIcon}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    display: "flex",
    flexDirection: "row",
    width: "100%",
    padding: PADDING.xl,
    justifyContent: "space-between",
    gap: GAP.xl,
  },
  statusContainer: {
    display: "flex",
    flexDirection: "row",
    gap: GAP.md,
    alignItems: "center",
    flexShrink: 1,
  },
})
