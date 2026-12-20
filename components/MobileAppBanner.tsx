import { Image } from "expo-image"
import { Link } from "expo-router"
import { Platform, Pressable, StyleSheet, View } from "react-native"
import {
  FONT_SIZE,
  FONT_WEIGHT,
  GAP,
  PADDING,
  RADIUS,
  useTheme,
} from "../utils/theme"
import { Text } from "./Styled"

const appStoreUrl = "https://testflight.apple.com/join/rAEtsbD6"
const playStoreUrl = "https://play.google.com/store/apps/details?id=org.freeaac"

export default function MobileAppBanner() {
  const theme = useTheme()

  if (Platform.OS !== "web") return null

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.surfaceContainer,
        },
      ]}
    >
      <Text
        style={{
          fontSize: FONT_SIZE.sm,
          fontWeight: FONT_WEIGHT.light,
          color: theme.onSurface,
        }}
      >
        For neural voices and voice cloning, try the mobile app
      </Text>
      <View style={styles.badges}>
        <Link href={appStoreUrl} target="_blank" asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Download on the App Store"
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
            accessibilityLabel="Get it on Google Play"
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
  container: {
    marginTop: "auto",
    borderRadius: RADIUS.lg,
    borderWidth: 1,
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
