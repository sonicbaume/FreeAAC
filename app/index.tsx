import BoardList from "@/components/Board/BoardList"
import { Link, useRouter } from "expo-router"
import {
  FilePlusCorner,
  MessageCircle,
  PackageOpen,
  SquareArrowRightEnter,
} from "lucide-react-native"
import { useEffect, useTransition } from "react"
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native"
import { ScrollView } from "react-native-gesture-handler"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import Animated, {
  configureReanimatedLogger,
  interpolate,
  ReanimatedLogLevel,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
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
  const fabExpanded = useSharedValue(1)

  useEffect(() => {
    fabExpanded.value = withDelay(3000, withTiming(0, { duration: 400 }))
  }, [fabExpanded])

  const fabAnimatedStyle = useAnimatedStyle(() => ({
    width: interpolate(fabExpanded.value, [0, 1], [56, 144]),
  }))

  const fabLabelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: fabExpanded.value,
    width: interpolate(fabExpanded.value, [0, 1], [0, 72]),
    marginLeft: interpolate(fabExpanded.value, [0, 1], [0, GAP.md]),
  }))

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
          fabAnimatedStyle,
        ]}
      >
        <Link href="https://support.free-aac.org/" asChild>
          <Pressable
            accessibilityLabel="Give feedback"
            style={styles.fabPressable}
          >
            <MessageCircle size={ICON_SIZE.lg} color={theme.onPrimary} />
            <Animated.View style={[styles.fabLabel, fabLabelAnimatedStyle]}>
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
})
