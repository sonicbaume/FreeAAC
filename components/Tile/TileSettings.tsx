import { useBoards } from "@/stores/boards"
import { stripObfExt } from "@/utils/file"
import {
  AACSemanticCategory,
  AACSemanticIntent,
} from "@willwade/aac-processors/browser"
import { useTranslation } from "react-i18next"
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
  ViewStyle,
} from "react-native"
import { FONT_SIZE, PADDING, RADIUS, useTheme } from "../../utils/theme"
import { BoardButton } from "../../utils/types"
import ColorPicker from "../ColorPicker"
import SheetPicker from "../SheetPicker"
import { Text } from "../Styled"
import TileDelete from "./TileDelete"

type PageOption = { value: string | undefined; label: string }

const touchScrollStyle =
  Platform.OS === "web" ?
    ({ touchAction: "pan-y" } as unknown as ViewStyle)
  : {}

const rowStyle = {
  display: "flex" as const,
  flexDirection: "row" as const,
  gap: 10,
  alignItems: "center" as const,
}

const labelStyle = {
  fontSize: 16,
  minWidth: 100,
  textAlign: "right" as const,
}

export function TileStyleSettings({
  button,
  setButton,
}: {
  button: BoardButton
  setButton: (button: BoardButton) => void
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const isVisible =
    button.visibility !== "Hidden" && button.visibility !== "Disabled"
  return (
    <ScrollView
      nestedScrollEnabled
      style={{ flex: 1, ...touchScrollStyle }}
      contentContainerStyle={{ display: "flex", gap: 20, padding: 20 }}
    >
      <View style={rowStyle}>
        <Text style={labelStyle}>{t("tile.background")}</Text>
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
      <View style={rowStyle}>
        <Text style={labelStyle}>{t("tile.border")}</Text>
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
      <View style={rowStyle}>
        <Text style={labelStyle}>{t("tile.text")}</Text>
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
      <View style={rowStyle}>
        <Text style={labelStyle}>{t("options.visibility.visible")}</Text>
        <Switch
          value={isVisible}
          onValueChange={(visible) =>
            setButton({
              ...button,
              visibility: visible ? "Visible" : "Hidden",
            })
          }
          thumbColor={theme.secondaryFixed}
          trackColor={{
            true: theme.secondary,
            false: theme.secondaryContainer,
          }}
          ios_backgroundColor={theme.secondaryContainer}
          //@ts-expect-error Property only available on web
          activeThumbColor={theme.secondaryFixed}
        />
      </View>
    </ScrollView>
  )
}

export function TileActionsSettings({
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
      style={{ flex: 1, ...touchScrollStyle }}
      contentContainerStyle={{ display: "flex", gap: 20, padding: 20 }}
    >
      <View style={rowStyle}>
        <Text style={labelStyle}>{t("tile.vocalization")}</Text>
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
      <View style={rowStyle}>
        <Text style={labelStyle}>{t("tile.navigate")}</Text>
        <SheetPicker
          items={[{ value: undefined, label: t("common.none") }, ...pagePaths]}
          value={button.semanticAction?.targetId}
          onChange={setNavigation}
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
