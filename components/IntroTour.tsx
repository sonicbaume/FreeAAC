import {
  LayoutGrid,
  LifeBuoy,
  LucideIcon,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
} from "lucide-react-native"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Linking, Modal, Pressable, StyleSheet, View } from "react-native"
import { useIsFirstTime, usePrefsActions } from "../stores/prefs"
import { feedbackUrl } from "../utils/consts"
import {
  FONT_SIZE,
  FONT_WEIGHT,
  GAP,
  ICON_SIZE,
  MAX_WIDTH,
  PADDING,
  RADIUS,
  useTheme,
} from "../utils/theme"
import { Button, Text } from "./Styled"

type Slide = {
  key: string
  Icon: LucideIcon
}

const slides: Slide[] = [
  { key: "welcome", Icon: Sparkles },
  { key: "boards", Icon: LayoutGrid },
  { key: "voices", Icon: Volume2 },
  { key: "customise", Icon: SlidersHorizontal },
  { key: "help", Icon: LifeBuoy },
]

export default function IntroTour() {
  const { t } = useTranslation()
  const theme = useTheme()
  const isFirstTime = useIsFirstTime()
  const { setIsFirstTime } = usePrefsActions()
  const [index, setIndex] = useState(0)

  if (!isFirstTime) return null

  const slide = slides[index]
  const Icon = slide.Icon
  const isLast = index === slides.length - 1

  const dismiss = () => {
    setIsFirstTime(false)
    setIndex(0)
  }

  const openSupport = () => {
    dismiss()
    void Linking.openURL(feedbackUrl)
  }

  return (
    <Modal
      visible={isFirstTime}
      transparent
      animationType="fade"
      onRequestClose={dismiss}
    >
      <View style={styles.backdrop}>
        <View
          accessibilityViewIsModal
          style={{ ...styles.dialog, backgroundColor: theme.surfaceContainer }}
        >
          <View style={styles.topRow}>
            <Text
              style={{
                fontSize: FONT_SIZE.sm,
                color: theme.onSurfaceVariant,
              }}
            >
              {t("introTour.step", {
                current: index + 1,
                total: slides.length,
              })}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("introTour.dismiss")}
              hitSlop={8}
              onPress={dismiss}
            >
              <X size={ICON_SIZE.lg} color={theme.onSurface} />
            </Pressable>
          </View>
          <View
            style={{
              ...styles.iconContainer,
              backgroundColor: theme.primaryContainer,
            }}
          >
            <Icon size={ICON_SIZE.xxl} color={theme.onPrimaryContainer} />
          </View>
          <Text
            style={{
              fontSize: FONT_SIZE.xxl,
              fontWeight: FONT_WEIGHT.semi,
              textAlign: "center",
            }}
          >
            {t(`introTour.slides.${slide.key}.title`)}
          </Text>
          <Text
            style={{
              fontSize: FONT_SIZE.md,
              color: theme.onSurfaceVariant,
              textAlign: "center",
              lineHeight: FONT_SIZE.md * 1.4,
            }}
          >
            {t(`introTour.slides.${slide.key}.body`)}
          </Text>
          <View style={styles.dots}>
            {slides.map((item, dotIndex) => (
              <View
                key={item.key}
                style={{
                  ...styles.dot,
                  ...(dotIndex === index ? styles.activeDot : {}),
                  backgroundColor:
                    dotIndex === index ? theme.primary : theme.outlineVariant,
                }}
              />
            ))}
          </View>
          {isLast && (
            <Button
              variant="outline"
              onPress={openSupport}
              style={{ width: "100%" }}
            >
              <LifeBuoy size={ICON_SIZE.md} color={theme.onSurface} />
              <Text>{t("introTour.visitSupport")}</Text>
            </Button>
          )}
          <View style={styles.actions}>
            {index > 0 && (
              <Button
                variant="ghost"
                onPress={() => setIndex((current) => current - 1)}
                style={{ flex: 1 }}
              >
                <Text>{t("introTour.back")}</Text>
              </Button>
            )}
            <Button
              variant="primary"
              onPress={
                isLast ? dismiss : () => setIndex((current) => current + 1)
              }
              style={{ flex: 1 }}
            >
              <Text style={{ color: theme.onPrimary }}>
                {isLast ? t("introTour.getStarted") : t("introTour.next")}
              </Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: PADDING.xl,
  },
  dialog: {
    width: "100%",
    maxWidth: MAX_WIDTH,
    padding: PADDING.xxl,
    borderRadius: RADIUS.xl,
    gap: GAP.lg,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconContainer: {
    alignSelf: "center",
    width: 72,
    height: 72,
    borderRadius: RADIUS.round,
    alignItems: "center",
    justifyContent: "center",
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: GAP.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.round,
  },
  activeDot: {
    width: 24,
  },
  actions: {
    flexDirection: "row",
    gap: GAP.lg,
  },
})
