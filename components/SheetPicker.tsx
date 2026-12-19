import { TrueSheet } from "@lodev09/react-native-true-sheet"
import { ChevronsUpDown, Trash2 } from "lucide-react-native"
import { ReactNode, useRef } from "react"
import { useTranslation } from "react-i18next"
import { Pressable, ScrollView, StyleSheet, View } from "react-native"
import {
  FONT_SIZE,
  GAP,
  ICON_SIZE,
  PADDING,
  RADIUS,
  useTheme,
} from "../utils/theme"
import SheetItem from "./SheetItem"
import { Button, Text } from "./Styled"

type Item = {
  value: string | undefined
  label: string
  icon?: ReactNode
  iconColor?: string
  onDelete?: () => void
}

export default function SheetPicker({
  items,
  value,
  onChange,
}: {
  items: Item[]
  value: string | undefined
  onChange: (item: Item) => void
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const ref = useRef<TrueSheet>(null)
  const shouldScroll = items.length > 10
  const item = items.find((i) => i.value === value)
  return (
    <>
      <Pressable
        style={{
          ...styles.selector,
          backgroundColor: theme.surfaceContainer,
        }}
        onPress={() => ref.current?.present()}
      >
        <View
          style={{
            display: "flex",
            flexShrink: 1,
            flexDirection: "row",
          }}
        >
          {item?.icon}
          <Text
            style={{ color: item?.value ? theme.onSurface : theme.outline }}
          >
            {item?.label ?? t("common.none")}
          </Text>
        </View>
        <ChevronsUpDown size={ICON_SIZE.md} color={theme.onSurface} />
      </Pressable>
      <TrueSheet
        ref={ref}
        detents={shouldScroll ? [0.75] : ["auto"]}
        backgroundColor={theme.surfaceContainer}
        style={{ padding: PADDING.xl }}
        scrollable={shouldScroll}
      >
        <ScrollView nestedScrollEnabled>
          {items.map((item, i) =>
            item.onDelete ?
              <View key={i} style={styles.itemRow}>
                <Button
                  variant="ghost"
                  onPress={() => {
                    onChange(item)
                    ref.current?.dismiss()
                  }}
                  style={{
                    flex: 1,
                    justifyContent: "flex-start",
                    gap: GAP.xl,
                    padding: PADDING.xl,
                  }}
                >
                  {item.icon}
                  <Text
                    style={{
                      fontSize: FONT_SIZE.xl,
                      color: theme.onSurface,
                    }}
                  >
                    {item.label}
                  </Text>
                </Button>
                <Button
                  variant="ghost"
                  accessibilityLabel={t("common.deleteItem", {
                    item: item.label,
                  })}
                  onPress={() => {
                    ref.current?.dismiss()
                    item.onDelete?.()
                  }}
                >
                  <Trash2 size={ICON_SIZE.md} color={theme.error} />
                </Button>
              </View>
            : <SheetItem
                key={i}
                label={item.label}
                icon={item.icon}
                onPress={() => {
                  onChange(item)
                  ref.current?.dismiss()
                }}
              />,
          )}
        </ScrollView>
      </TrueSheet>
    </>
  )
}

const styles = StyleSheet.create({
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  selector: {
    display: "flex",
    justifyContent: "space-between",
    flexDirection: "row",
    alignItems: "center",
    gap: GAP.xs,
    padding: PADDING.lg,
    borderRadius: RADIUS.lg,
    maxWidth: 200,
  },
})
