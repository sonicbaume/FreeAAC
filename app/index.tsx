import BoardList from "@/components/Board/BoardList"
import { Link, useRouter } from "expo-router"
import {
  FilePlusCorner,
  MessageCircle,
  PackageOpen,
  SquareArrowRightEnter,
} from "lucide-react-native"
import { useTransition } from "react"
import { ActivityIndicator, StyleSheet, View } from "react-native"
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
      <Link href="https://support.free-aac.org/" asChild>
        <Button
          variant="primary"
          accessibilityLabel="Give feedback"
          style={StyleSheet.flatten([
            styles.fab,
            { bottom: insets.bottom + PADDING.xl, right: PADDING.xl },
          ])}
        >
          <MessageCircle size={ICON_SIZE.lg} color={theme.onPrimary} />
        </Button>
      </Link>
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
    width: 56,
    height: 56,
    borderRadius: RADIUS.round,
    padding: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
    elevation: 4,
  },
})
