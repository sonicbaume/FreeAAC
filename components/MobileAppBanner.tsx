import { Image } from "expo-image"
import { Link } from "expo-router"
import { X } from "lucide-react-native"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native"
import {
  FONT_SIZE,
  FONT_WEIGHT,
  GAP,
  ICON_SIZE,
  PADDING,
  RADIUS,
  useTheme,
} from "../utils/theme"
import { Text } from "./Styled"

const appStoreUrl = "https://testflight.apple.com/join/rAEtsbD6"
const playStoreUrl = "https://play.google.com/store/apps/details?id=org.freeaac"

let dismissedForSession = false

export default function MobileAppBanner() {
  const { t } = useTranslation()
  const theme = useTheme()
  const { width } = useWindowDimensions()
  const [dismissed, setDismissed] = useState(dismissedForSession)

  if (Platform.OS !== "web" || dismissed) return null

  const dismiss = () => {
    dismissedForSession = true
    setDismissed(true)
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.surface,
          shadowColor: theme.outlineVariant,
          shadowOffset: { width: 0, height: 0 },
          shadowRadius: 4,
          marginTop: width > 750 ? "auto" : 0,
        },
      ]}
    >
      <View style={styles.header}>
        <Text
          style={{
            flex: 1,
            fontSize: FONT_SIZE.sm,
            fontWeight: FONT_WEIGHT.light,
            color: theme.onSurface,
            textAlign: "center",
            paddingHorizontal: PADDING.lg,
          }}
        >
          {t("mobileAppBanner.message")}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("mobileAppBanner.dismiss")}
          hitSlop={8}
          onPress={dismiss}
        >
          <X size={ICON_SIZE.md} color={theme.onSurfaceVariant} />
        </Pressable>
      </View>
      <View style={styles.badges}>
        <Link href={appStoreUrl} target="_blank" asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t("mobileAppBanner.appStore")}
          >
            <Image
              source={{ uri: "/appstore.png" }}
              style={styles.appStoreBadge}
              contentFit="contain"
            />
          </Pressable>
        </Link>
        <Link href={playStoreUrl} target="_blank" asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t("mobileAppBanner.googlePlay")}
          >
            <Image
              source={{ uri: "/playstore.png" }}
              style={styles.playStoreBadge}
              contentFit="contain"
            />
          </Pressable>
        </Link>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    alignSelf: "stretch",
    gap: GAP.md,
  },
  container: {
    borderRadius: RADIUS.lg,
    borderWidth: 0,
    padding: PADDING.lg,
    gap: GAP.md,
    alignItems: "center",
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: GAP.md,
  },
  appStoreBadge: {
    height: 44,
    aspectRatio: 440 / 150,
  },
  playStoreBadge: {
    height: 44,
    aspectRatio: 566 / 171,
  },
})
