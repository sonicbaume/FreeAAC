import { TrueSheet } from "@lodev09/react-native-true-sheet"
import { RefObject } from "react"
import { useTranslation } from "react-i18next"
import { View } from "react-native"
import { FONT_SIZE, GAP, PADDING, useTheme } from "../../utils/theme"
import { Text } from "../Styled"
import PageAdd from "./PageAdd"

export default function PageAddSheet({
  ref,
  onAdd,
  numPages,
}: {
  ref: RefObject<TrueSheet | null>
  onAdd: (name: string, rows: number, cols: number) => Promise<void>
  numPages: number
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  return (
    <TrueSheet
      ref={ref}
      detents={["auto"]}
      backgroundColor={theme.surface}
      style={{ padding: PADDING.xl }}
    >
      <View style={{ padding: PADDING.xl, gap: GAP.lg }}>
        <Text style={{ fontSize: FONT_SIZE.lg, textAlign: "center" }}>
          {t("pages.addPage")}
        </Text>
        <PageAdd
          onPress={onAdd}
          defaultName={t("pages.defaultName", { number: numPages + 1 })}
        />
      </View>
    </TrueSheet>
  )
}
