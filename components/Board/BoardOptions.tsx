import { useDefaultBoardId, usePrefsActions } from "@/stores/prefs"
import { TrueSheet } from "@lodev09/react-native-true-sheet"
import { Pencil, SquareArrowRightExit, Star, Trash2 } from "lucide-react-native"
import { useState, useTransition } from "react"
import { useTranslation } from "react-i18next"
import { ActivityIndicator } from "react-native"
import { useBoards, usePagesetActions } from "../../stores/boards"
import { handleError } from "../../utils/error"
import { deleteBoard, exportBoard } from "../../utils/file"
import { ICON_SIZE, PADDING, useTheme } from "../../utils/theme"
import DialogConfirm from "../DialogConfirm"
import DialogRename from "../DialogRename"
import SheetItem from "../SheetItem"

export default function BoardOptions({
  ref,
  boardId,
}: {
  ref: React.RefObject<TrueSheet | null>
  boardId: string | undefined
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const boards = useBoards()
  const { removeBoard, updateBoard } = usePagesetActions()
  const { setDefaultBoardId } = usePrefsActions()
  const defaultBoardId = useDefaultBoardId()
  const isDefaultBoard = defaultBoardId === boardId
  const [showRenameDialog, setShowRenameDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isExporting, startExporting] = useTransition()
  const board = boards.find((b) => b.id === boardId)

  const handleExport = async () => {
    if (!board) return handleError(t("errors.noBoardFound"))
    startExporting(async () => {
      await exportBoard(board.id, board.name, "obz")
      ref.current?.dismiss()
    })
  }

  const handleRename = (name: string | undefined) => {
    if (!board) return handleError(t("errors.noBoardFound"))
    if (!name) return handleError(t("errors.noNameProvided"))
    updateBoard(board.id, { name })
    setShowRenameDialog(false)
    ref.current?.dismiss()
  }

  const handleDelete = async () => {
    if (!board) return handleError(t("errors.noBoardFound"))
    await deleteBoard(board.id)
    removeBoard(board.id)
    if (isDefaultBoard) setDefaultBoardId(undefined)
    setShowDeleteDialog(false)
    ref.current?.dismiss()
  }

  return (
    <>
      <TrueSheet
        ref={ref}
        detents={["auto"]}
        backgroundColor={theme.surfaceContainer}
        style={{ padding: PADDING.xl }}
      >
        <SheetItem
          label={t("boards.openOnLaunch")}
          icon={
            <Star
              size={ICON_SIZE.lg}
              color={theme.onSurface}
              fill={theme.onSurface}
              fillOpacity={isDefaultBoard ? 1 : 0}
            />
          }
          onPress={() => {
            if (isDefaultBoard) setDefaultBoardId(undefined)
            else setDefaultBoardId(boardId)
            ref.current?.dismiss()
          }}
        />
        <SheetItem
          label={t("boards.exportAsObz")}
          icon={
            isExporting ?
              <ActivityIndicator size="small" color={theme.onSurface} />
            : <SquareArrowRightExit
                size={ICON_SIZE.lg}
                color={theme.onSurface}
              />
          }
          onPress={handleExport}
        />
        <SheetItem
          label={t("boards.renameBoard")}
          icon={<Pencil size={ICON_SIZE.lg} color={theme.onSurface} />}
          onPress={() => {
            setShowRenameDialog(true)
            ref.current?.dismiss()
          }}
        />
        <SheetItem
          label={t("boards.deleteBoard")}
          icon={<Trash2 size={ICON_SIZE.lg} color={theme.onSurface} />}
          onPress={() => {
            setShowDeleteDialog(true)
            ref.current?.dismiss()
          }}
        />
      </TrueSheet>
      <DialogRename
        initialText={board?.name}
        visible={showRenameDialog}
        onCancel={() => setShowRenameDialog(false)}
        onConfirm={handleRename}
      />
      <DialogConfirm
        visible={showDeleteDialog}
        onCancel={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        message={t("boards.deleteConfirm", { name: board?.name ?? "" })}
      />
    </>
  )
}
