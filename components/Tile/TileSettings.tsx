import { useBoards } from "@/stores/boards"
import { stripObfExt } from "@/utils/file"
import {
  AACSemanticCategory,
  AACSemanticIntent,
} from "@willwade/aac-processors/browser"
import { useTranslation } from "react-i18next"
import { ScrollView, StyleSheet, TextInput, View } from "react-native"
import { ButtonVisibility, buttonVisibilityValues } from "../../utils/consts"
import { FONT_SIZE, PADDING, RADIUS, useTheme } from "../../utils/theme"
import { BoardButton } from "../../utils/types"
import ColorPicker from "../ColorPicker"
import SheetPicker from "../SheetPicker"
import { Text } from "../Styled"
import TileDelete from "./TileDelete"

type PageOption = { value: string | undefined; label: string }

export default function TileSettings({
  boardId,
  button,
  setButton,
  deleteTile,
}: {
  boardId: string | string[]
  button: BoardButton
  setButton: (button: BoardButton) => void
  deleteTile: () => void
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const boards = useBoards()
  const pages = boards.find((b) => b.id === boardId)?.pages ?? []
  const pagePaths = pages.map((p) => {
    return { value: stripObfExt(p.path), label: p.name }
  })

  const setVocalization = (message: string) => {
    setButton({
      ...button,
      message,
      semanticAction:
        button.semanticAction ?
          { ...button.semanticAction, text: message }
        : undefined,
    })
  }
  const setNavigation = (item: PageOption) => {
    if (item.value === undefined) {
      setButton({
        ...button,
        semanticAction: {
          category: AACSemanticCategory.COMMUNICATION,
          intent: AACSemanticIntent.SPEAK_TEXT,
          text: button.message,
        },
      })
    } else {
      setButton({
        ...button,
        semanticAction: {
          category: AACSemanticCategory.NAVIGATION,
          intent: AACSemanticIntent.NAVIGATE_TO,
          targetId: item.value,
          fallback: {
            type: "NAVIGATE",
            targetPageId: item.value,
          },
        },
        targetPageId: item.value,
      })
    }
  }
  return (
    <ScrollView
      nestedScrollEnabled
      contentContainerStyle={{ display: "flex", gap: 20, padding: 20 }}
    >
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 16, minWidth: 100, textAlign: "right" }}>
          {t("tile.vocalization")}
        </Text>
        <TextInput
          value={button.message}
          onChangeText={setVocalization}
          placeholder={button.label}
          style={{
            ...styles.input,
            borderColor: theme.outline,
            color: theme.onSurface,
          }}
        />
      </View>
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 16, minWidth: 100, textAlign: "right" }}>
          {t("tile.navigate")}
        </Text>
        <SheetPicker
          items={[
            { value: undefined, label: t("common.none") },
            ...pagePaths,
          ]}
          value={button.semanticAction?.targetId}
          onChange={setNavigation}
        />
      </View>
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 16, minWidth: 100, textAlign: "right" }}>
          {t("tile.background")}
        </Text>
        <ColorPicker
          color={button.style?.backgroundColor}
          onChange={(backgroundColor) =>
            setButton({
              ...button,
              style: {
                ...button.style,
                backgroundColor,
              },
            })
          }
        />
      </View>
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 16, minWidth: 100, textAlign: "right" }}>
          {t("tile.border")}
        </Text>
        <ColorPicker
          color={button.style?.borderColor}
          onChange={(borderColor) =>
            setButton({
              ...button,
              style: {
                ...button.style,
                borderColor,
              },
            })
          }
        />
      </View>
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 16, minWidth: 100, textAlign: "right" }}>
          {t("tile.text")}
        </Text>
        <ColorPicker
          color={button.style?.fontColor}
          onChange={(fontColor) =>
            setButton({
              ...button,
              style: {
                ...button.style,
                fontColor,
              },
            })
          }
        />
      </View>
      <View
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 16, minWidth: 100, textAlign: "right" }}>
          {t("tile.visibility")}
        </Text>
        <SheetPicker
          items={buttonVisibilityValues.map(({ value, labelKey }) => ({
            value,
            label: t(labelKey),
          }))}
          value={button.visibility ?? "Visible"}
          onChange={({ value, label }) =>
            setButton({
              ...button,
              visibility: value as ButtonVisibility,
            })
          }
        />
      </View>
      <TileDelete onPress={deleteTile} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  input: {
    flex: 1,
    paddingVertical: PADDING.lg,
    paddingLeft: PADDING.lg,
    fontSize: FONT_SIZE.md,
    borderWidth: 1,
    borderRadius: RADIUS.md,
  },
})
