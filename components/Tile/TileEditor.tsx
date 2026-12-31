import { TrueSheet } from "@lodev09/react-native-true-sheet"
import { useLocalSearchParams } from "expo-router"
import {
  Camera,
  Check,
  Palette,
  Shapes,
  Upload,
  Zap,
} from "lucide-react-native"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  TextStyle,
  useWindowDimensions,
  View,
} from "react-native"
import { EditTile } from "../../app/[boardId]"
import { usePagesetActions } from "../../stores/boards"
import { handleError } from "../../utils/error"
import { selectImage } from "../../utils/file"
import {
  FONT_SIZE,
  GAP,
  ICON_SIZE,
  PADDING,
  RADIUS,
  useTheme,
} from "../../utils/theme"
import { BoardButton, TileImage as TileImageData } from "../../utils/types"
import { Button, Text } from "../Styled"
import SymbolPicker, { SymbolSearchBar } from "../SymbolPicker"
import TileImage from "./TileImage"
import { TileActionsSettings, TileStyleSettings } from "./TileSettings"

type Tab = "symbol" | "style" | "actions"

const sheetDetent = 0.95

const webOutlineReset =
  Platform.OS === "web" ?
    ({ outlineStyle: "none" } as unknown as TextStyle)
  : {}

const tabs: Tab[] = ["symbol", "style", "actions"]

const tabIcons = {
  symbol: Shapes,
  style: Palette,
  actions: Zap,
} as const

const TabSelector = ({
  tab,
  setTab,
}: {
  tab: Tab
  setTab: (tab: Tab) => void
}) => {
  const theme = useTheme()
  const { t } = useTranslation()
  const labels: Record<Tab, string> = {
    symbol: t("tile.symbol"),
    style: t("tile.style"),
    actions: t("tile.actions"),
  }
  return (
    <View
      style={{ flexDirection: "row", backgroundColor: theme.surfaceContainer }}
    >
      {tabs.map((item) => {
        const Icon = tabIcons[item]
        const color = tab === item ? theme.onSurface : theme.outline
        return (
          <Pressable
            key={item}
            style={{
              ...styles.tabButton,
              borderBottomColor: color,
              borderBottomWidth: tab === item ? 2 : 1,
            }}
            onPress={() => setTab(item)}
          >
            <Icon size={ICON_SIZE.md} color={color} />
            <Text style={{ ...styles.tabButtonText, color }}>
              {labels[item]}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export default function TileEditor({
  ref,
  tile,
  setTile,
  onClose,
}: {
  ref: React.RefObject<TrueSheet | null>
  tile: EditTile | undefined
  setTile: (tile: EditTile) => void
  onClose: () => void
}) {
  const theme = useTheme()
  const { t } = useTranslation()
  const { height: windowHeight } = useWindowDimensions()
  const [viewportHeight, setViewportHeight] = useState(() =>
    (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.visualViewport
    ) ?
      window.visualViewport.height
    : windowHeight,
  )
  const { boardId } = useLocalSearchParams()
  const { setSymbolSearchText } = usePagesetActions()
  const button = tile?.button
  const image = tile?.image
  const setButton = (
    newButton: BoardButton | undefined,
    newImage: TileImageData | undefined,
  ) => {
    if (tile)
      setTile({
        button: newButton,
        image: newImage,
        index: tile.index,
      })
  }
  const [tab, setTab] = useState<Tab>("symbol")
  const [labelFocused, setLabelFocused] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const labelInputRef = useRef<TextInput>(null)

  useEffect(() => {
    if (Platform.OS !== "web") {
      const show = Keyboard.addListener("keyboardDidShow", () =>
        setKeyboardOpen(true),
      )
      const hide = Keyboard.addListener("keyboardDidHide", () =>
        setKeyboardOpen(false),
      )
      return () => {
        show.remove()
        hide.remove()
      }
    }
    if (typeof window === "undefined") return
    const update = () => {
      const height = window.visualViewport?.height ?? window.innerHeight
      setViewportHeight(height)
      const isCoarsePointer =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(pointer: coarse)").matches
      setKeyboardOpen(
        isCoarsePointer &&
          (height < window.innerHeight - 100 ||
            height < window.screen.height * 0.75),
      )
    }
    const target = window.visualViewport ?? window
    target.addEventListener("resize", update)
    return () => {
      target.removeEventListener("resize", update)
    }
  }, [])

  const selectTab = (newTab: Tab) => {
    if (newTab !== "symbol") setSearchFocused(false)
    setTab(newTab)
  }

  const handleDismiss = () => {
    setLabelFocused(false)
    setSearchFocused(false)
    setKeyboardOpen(false)
    onClose()
  }

  const deleteTile = () => {
    setButton(undefined, undefined)
    ref.current?.dismiss()
  }

  const onSelectImage = async (takePhoto: boolean) => {
    if (!button) return
    try {
      const newImage = await selectImage(takePhoto)
      if (newImage) setButton(button, newImage)
    } catch (e) {
      handleError(e)
    }
  }

  const previewUri =
    image?.data ?? image?.url ?? image?.data_url ?? button?.image
  const previewBackground =
    button?.style?.backgroundColor ?? theme.surfaceContainer
  const previewBorderColor = button?.style?.borderColor
  const previewBorderWidth = button?.style?.borderWidth ?? 2
  const previewTextColor =
    button?.style?.fontColor ??
    (button?.style?.backgroundColor ? "#000" : theme.onSurface)
  const layoutHeight =
    Platform.OS === "web" && typeof window !== "undefined" ?
      window.innerHeight
    : windowHeight
  const sheetHeight = layoutHeight * sheetDetent
  const sheetTop = layoutHeight - sheetHeight
  const contentHeight = Math.max(
    0,
    Math.min(sheetHeight, viewportHeight - sheetTop),
  )
  const hidePreview = searchFocused && keyboardOpen

  return (
    <TrueSheet
      ref={ref}
      detents={[sheetDetent]}
      onDidPresent={() => labelInputRef.current?.focus()}
      onWillDismiss={handleDismiss}
      draggable={!searchFocused}
      backgroundColor={theme.surface}
    >
      {button && (
        <View
          style={
            Platform.OS === "web" ? { height: contentHeight } : { flex: 1 }
          }
        >
          {!hidePreview && <>
            <View
              style={{
                paddingHorizontal: PADDING.lg,
                paddingTop: PADDING.lg,
                backgroundColor: theme.surfaceContainer,
              }}
            >
              <View
                style={{
                  ...styles.preview,
                  backgroundColor: previewBackground,
                  ...(previewBorderColor ?
                    {
                      borderColor: previewBorderColor,
                      borderWidth: previewBorderWidth,
                      borderStyle: "solid",
                    }
                  : {}),
                }}
              >
                <Button
                  variant="primary"
                  onPress={() => ref.current?.dismiss()}
                  style={styles.saveButton}
                >
                  <Check size={ICON_SIZE.md} color={theme.onPrimary} />
                  <Text style={{ color: theme.onPrimary }}>
                    {t("common.save")}
                  </Text>
                </Button>
                <View style={styles.previewButtons}>
                  <Button
                    variant="primary"
                    onPress={() => onSelectImage(true)}
                    style={styles.cornerButton}
                  >
                    <Camera size={ICON_SIZE.md} color={theme.onPrimary} />
                  </Button>
                  <Button
                    variant="primary"
                    onPress={() => onSelectImage(false)}
                    style={styles.cornerButton}
                  >
                    <Upload size={ICON_SIZE.md} color={theme.onPrimary} />
                  </Button>
                </View>
                {previewUri && (
                  <TileImage uri={previewUri} style={styles.previewImage} />
                )}
                <View style={styles.previewLabelContainer}>
                  <TextInput
                    ref={labelInputRef}
                    onFocus={() => setLabelFocused(true)}
                    onBlur={() => setLabelFocused(false)}
                    value={button.label}
                    onChangeText={(label) => {
                      if (!button) return
                      setButton(
                        {
                          ...button,
                          label,
                          message: label,
                          semanticAction:
                            button.semanticAction ?
                              { ...button.semanticAction, text: label }
                            : undefined,
                        },
                        image,
                      )
                      setSymbolSearchText(label)
                    }}
                    style={{
                      ...styles.previewInput,
                      backgroundColor: previewBackground,
                      borderColor:
                        labelFocused ? "#555555" : "rgba(128, 128, 128, 0.35)",
                      boxShadow:
                        labelFocused ?
                          "0 0 0 2px rgba(85, 85, 85, 0.25)"
                        : "0 0 4px rgba(0, 0, 0, 0.15)",
                      color: previewTextColor,
                      fontSize: button.style?.fontSize ?? FONT_SIZE.lg,
                      outlineWidth: 0,
                      outlineColor: "#555555",
                      ...webOutlineReset,
                    }}
                    placeholderTextColor="#666"
                  />
                </View>
              </View>
            </View>
          <TabSelector tab={tab} setTab={selectTab} />
          </>}
          <View style={{ flex: 1 }}>
            {tab === "symbol" && (
              <SymbolPicker
                label={button.label}
                symbol={image}
                onSelect={(newImage) => setButton({ ...button }, newImage)}
              />
            )}
            {tab === "style" && (
              <TileStyleSettings
                button={button}
                setButton={(newButton) => setButton(newButton, image)}
              />
            )}
            {tab === "actions" && (
              <TileActionsSettings
                boardId={boardId}
                button={button}
                setButton={(newButton) => setButton(newButton, image)}
                deleteTile={deleteTile}
              />
            )}
          </View>
          {tab === "symbol" && (
            <SymbolSearchBar onFocusChange={setSearchFocused} />
          )}
        </View>
      )}
    </TrueSheet>
  )
}

const styles = StyleSheet.create({
  preview: {
    height: 200,
    borderRadius: RADIUS.lg,
    overflow: "hidden",
    position: "relative",
    justifyContent: "flex-end",
  },
  previewImage: {
    flex: 1,
    width: "100%",
    pointerEvents: "none",
  },
  previewLabelContainer: {
    padding: PADDING.md,
  },
  previewInput: {
    paddingVertical: PADDING.md,
    paddingHorizontal: PADDING.lg,
    textAlign: "center",
    borderWidth: 1,
    borderRadius: RADIUS.md,
  },
  saveButton: {
    position: "absolute",
    top: PADDING.md,
    right: PADDING.md,
    zIndex: 1,
    height: 36,
    paddingVertical: 0,
    paddingHorizontal: PADDING.lg,
    borderRadius: RADIUS.round,
  },
  previewButtons: {
    position: "absolute",
    top: PADDING.md,
    left: PADDING.md,
    zIndex: 1,
    flexDirection: "row",
    gap: GAP.md,
  },
  cornerButton: {
    width: 36,
    height: 36,
    padding: 0,
    borderRadius: RADIUS.round,
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: GAP.xs,
    height: 40,
  },
  tabButtonText: {
    fontSize: FONT_SIZE.md,
    color: "grey",
  },
})
