import BoardList from "@/components/Board/BoardList"
import { Link, useFocusEffect, useRouter } from "expo-router"
import {
  FilePlusCorner,
  MessageCircle,
  PackageOpen,
  SquareArrowRightEnter,
} from "lucide-react-native"
import { useCallback, useState, useTransition } from "react"
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  View,
} from "react-native"
import { ScrollView } from "react-native-gesture-handler"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import {
  configureReanimatedLogger,
  ReanimatedLogLevel,
} from "react-native-reanimated"
import { Button, Text } from "../components/Styled"
import { usePagesetActions } from "../stores/boards"
import { handleError } from "../utils/error"
import { importBoardFile } from "../utils/file"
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

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
})

export default function Index() {
  const theme = useTheme()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { addBoard } = usePagesetActions()
  const [loading, startLoading] = useTransition()
  const [labelWidth, setLabelWidth] = useState(72)
  const [progress] = useState(() => new Animated.Value(0))
  const expandedWidth = ICON_SIZE.lg + GAP.md + labelWidth + PADDING.xl * 2

  useFocusEffect(
    useCallback(() => {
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
    }, [progress]),
  )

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

  const openFile = async () => {
    try {
      startLoading(async () => {
        const board = await importBoardFile()
        if (!board) return
        addBoard(board)
        router.push({ pathname: "/[boardId]", params: { boardId: board.id } })
      })
    } catch (e) {
      handleError(e)
    }
  }

  return (
    <View style={{ flex: 1 }}>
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
          Feedback
        </Text>
      </View>
      <View style={{ ...styles.container }}>
        <ScrollView style={{ flexGrow: 0, minHeight: 80 }}>
          <Text
            style={{
              fontSize: FONT_SIZE.md,
              fontWeight: FONT_WEIGHT.semi,
              paddingBottom: PADDING.xl,
            }}
          >
            My boards
          </Text>
          <BoardList />
          {loading && (
            <ActivityIndicator size="large" color={theme.onSurface} />
          )}
        </ScrollView>
        {!loading && (
          <View style={{ gap: GAP.md }}>
            <Button variant="outline" onPress={() => router.push("/templates")}>
              <PackageOpen size={ICON_SIZE.md} color={theme.onSurface} />
              <Text style={{ color: theme.onSurface }}>View templates</Text>
            </Button>
            <Link href="/create" asChild>
              <Button variant="outline">
                <FilePlusCorner size={ICON_SIZE.md} color={theme.onSurface} />
                <Text>Create board</Text>
              </Button>
            </Link>
            <Button variant="outline" onPress={openFile}>
              <SquareArrowRightEnter
                size={ICON_SIZE.md}
                color={theme.onSurface}
              />
              <Text>Import board</Text>
            </Button>
          </View>
        )}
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
        <Link href="https://support.free-aac.org/" asChild>
          <Pressable
            accessibilityLabel="Give feedback"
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
                Feedback
              </Text>
            </Animated.View>
          </Pressable>
        </Link>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-start",
    marginHorizontal: "auto",
    width: "100%",
    maxWidth: MAX_WIDTH,
    padding: PADDING.xl,
    gap: GAP.xxl,
  },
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
