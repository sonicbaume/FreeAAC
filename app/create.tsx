import { handleError } from "@/utils/error"
import { useRouter } from "expo-router"
import { useTranslation } from "react-i18next"
import { ScrollView, StyleSheet, View } from "react-native"
import PageAdd from "../components/Page/PageAdd"
import { usePagesetActions } from "../stores/boards"
import { generateNewBoard } from "../utils/boards"
import { saveBoard } from "../utils/file"
import { GAP, MAX_WIDTH, PADDING } from "../utils/theme"
import { uuid } from "../utils/uuid"

export default function Create() {
  const { t } = useTranslation()
  const { addBoard, toggleEditMode } = usePagesetActions()
  const { replace } = useRouter()

  const createBoard = async (name: string, rows: number, cols: number) => {
    const id = uuid()
    const { tree, pages } = generateNewBoard(rows, cols)
    if (!tree.rootId) return handleError(t("errors.rootPageNotFound"))
    await saveBoard(id, tree)
    addBoard({ id, name, pages, rootPage: tree.rootId })
    toggleEditMode()
    replace(`/${id}/${tree.rootId}`)
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }}>
        <View
          style={{
            ...styles.container,
            paddingBottom: 200,
          }}
        >
          <PageAdd
            onPress={createBoard}
            defaultName={t("pages.newBoardDefaultName")}
          />
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: MAX_WIDTH,
    maxWidth: "100%",
    padding: PADDING.xl,
    marginHorizontal: "auto",
    gap: GAP.lg,
  },
})
