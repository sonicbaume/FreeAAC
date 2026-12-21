import { Link } from "expo-router"
import { MessageCircle } from "lucide-react-native"
import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Animated, Pressable, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { feedbackUrl } from "../utils/consts"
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

export default function FeedbackFab() {
  const theme = useTheme()
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const [labelWidth, setLabelWidth] = useState(72)
  const [progress] = useState(() => new Animated.Value(0))
  const expandedWidth = ICON_SIZE.lg + GAP.md + labelWidth + PADDING.xl * 2

  useEffect(() => {
    progress.stopAnimation()
    progress.setValue(0)
    Animated.sequence([
      Animated.timing(progress, {
        toValue: 1,
        duration: 400,
        useNativeDriver: false,
      }),
      Animated.delay(3000),
      Animated.timing(progress, {
        toValue: 0,
        duration: 400,
        useNativeDriver: false,
      }),
    ]).start()
    return () => progress.stopAnimation()
  }, [progress])

  const handleHoverIn = useCallback(() => {
    progress.stopAnimation()
    Animated.timing(progress, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start()
  }, [progress])

  const handleHoverOut = useCallback(() => {
    progress.stopAnimation()
    Animated.timing(progress, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start()
  }, [progress])

  const fabWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [56, expandedWidth],
  })
  const labelWidthStyle = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, labelWidth],
  })
  const labelMarginLeft = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, GAP.md],
  })

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <View pointerEvents="none" style={styles.measure}>
        <Text
          onLayout={(event) => {
            const width = Math.ceil(event.nativeEvent.layout.width) + 4
            setLabelWidth((current) =>
              Math.abs(current - width) > 0.5 ? width : current,
            )
          }}
          style={{ fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semi }}
        >
          {t("feedback.label")}
        </Text>
      </View>
      <Animated.View
        style={[
          styles.fab,
          {
            bottom: insets.bottom + PADDING.xl,
            right: PADDING.xl,
            backgroundColor: theme.primary,
          },
          { width: fabWidth },
        ]}
      >
        <Link href={feedbackUrl} asChild>
          <Pressable
            accessibilityLabel={t("feedback.give")}
            onHoverIn={handleHoverIn}
            onHoverOut={handleHoverOut}
            style={styles.fabPressable}
          >
            <MessageCircle size={ICON_SIZE.lg} color={theme.onPrimary} />
            <Animated.View
              style={[
                styles.fabLabel,
                {
                  opacity: progress,
                  width: labelWidthStyle,
                  marginLeft: labelMarginLeft,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={{
                  color: theme.onPrimary,
                  fontSize: FONT_SIZE.md,
                  fontWeight: FONT_WEIGHT.semi,
                }}
              >
                {t("feedback.label")}
              </Text>
            </Animated.View>
          </Pressable>
        </Link>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    height: 56,
    borderRadius: RADIUS.round,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
    elevation: 4,
  },
  fabPressable: {
    width: "100%",
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  fabLabel: {
    overflow: "hidden",
    justifyContent: "center",
  },
  measure: {
    position: "absolute",
    opacity: 0,
    top: 0,
    left: 0,
  },
})
