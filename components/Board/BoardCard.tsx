import { handleError } from "@/utils/error"
import { importBoard } from "@/utils/file"
import { useAssets } from "expo-asset"
import { Image } from "expo-image"
import { Link, useRouter } from "expo-router"
import { Download } from "lucide-react-native"
import { useTransition } from "react"
import { useTranslation } from "react-i18next"
import { ActivityIndicator, StyleSheet, View } from "react-native"
import { usePagesetActions } from "../../stores/boards"
import {
  BoardTemplate,
  licenseImageMap,
  licenseLinkMap,
} from "../../utils/consts"
import { FONT_SIZE, GAP, MAX_WIDTH, RADIUS, useTheme } from "../../utils/theme"
import { Button, Text } from "../Styled"

export default function BoardCard({ board }: { board: BoardTemplate }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const [assets] = useAssets([licenseImageMap.light[board.license]])
  const sizeMB = Math.max(board.size / 1024 / 1024, 1).toFixed(0)
  const [isLoading, startLoading] = useTransition()
  const { replace } = useRouter()
  const { addBoard } = usePagesetActions()

  const load = () => {
    startLoading(async () => {
      try {
        const importedBoard = await importBoard(board.url)
        addBoard({ ...importedBoard, name: board.name })
        replace({
          pathname: "/[boardId]",
          params: { boardId: importedBoard.id },
        })
      } catch (e) {
        console.error(e)
        handleError(t("errors.unableToDownloadFile"))
      }
    })
  }

  return (
    <View style={{ ...styles.card, backgroundColor: theme.surfaceContainer }}>
      <Image
        source={board.imageUrl}
        style={{ width: "100%", aspectRatio: 1.91, marginBottom: GAP.xs }}
        contentFit="fill"
      />
      <View style={{ padding: 10 }}>
        <Text style={{ fontSize: FONT_SIZE.xl, color: theme.onSurface }}>
          {board.name}
        </Text>
        <View
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: FONT_SIZE.sm, color: theme.onSurface }}>
            {board.author}
          </Text>
          {assets && (
            <Link href={licenseLinkMap[board.license]} target="_blank" asChild>
              <Image
                source={assets[0]}
                style={{ aspectRatio: 82 / 31, width: 50 }}
              />
            </Link>
          )}
        </View>
      </View>
      <Button
        variant="primary"
        onPress={load}
        disabled={isLoading}
        style={{ borderRadius: 0 }}
      >
        {!isLoading && (
          <>
            <Download size={20} color={theme.onPrimary} />
            <Text style={{ color: theme.onPrimary }}>
              {t("boards.install", { size: sizeMB })}
            </Text>
          </>
        )}
        {isLoading && (
          <>
            <ActivityIndicator size="small" color={theme.onPrimary} />
            <Text style={{ color: theme.onPrimary }}>
              {t("boards.installing")}
            </Text>
          </>
        )}
      </Button>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    width: MAX_WIDTH / 2 - GAP.xl * 2,
    maxWidth: "90%",
    borderRadius: RADIUS.xl,
    overflow: "hidden",
  },
})
