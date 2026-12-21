import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useTheme } from "../../utils/theme"
import DialogConfirm from "../DialogConfirm"
import { Button, Text } from "../Styled"

export default function TileDelete({ onPress }: { onPress: () => void }) {
  const theme = useTheme()
  const { t } = useTranslation()
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  return (
    <>
      <Button variant="destructive" onPress={() => setShowConfirmDialog(true)}>
        <Text style={{ color: theme.onError }}>{t("common.delete")}</Text>
      </Button>
      {showConfirmDialog && (
        <DialogConfirm
          visible={showConfirmDialog}
          onCancel={() => setShowConfirmDialog(false)}
          onConfirm={() => {
            onPress()
            setShowConfirmDialog(false)
          }}
        />
      )}
    </>
  )
}
