import { TrueSheet } from "@lodev09/react-native-true-sheet"
import { Image } from "expo-image"
import { useLocalSearchParams } from "expo-router"
import {
  Camera,
  Check,
  Palette,
  Shapes,
  Upload,
  Zap,
} from "lucide-react-native"
import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react"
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
import { fetchSymbolData } from "../../utils/symbols"
import {
  resetWindowScroll,
  useLockDocumentScroll,
} from "../../utils/useLockDocumentScroll"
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
import SymbolPicker from "../SymbolPicker"
import { SymbolSearchBar } from "../SymbolSearchBar"
import TileImage from "./TileImage"
import { TileActionsSettings, TileStyleSettings } from "./TileSettings"

type Tab = "symbol" | "style" | "actions"

type ValueOrUpdater<T> = T | ((current: T) => T)

const resolveUpdater = <T,>(value: ValueOrUpdater<T>, current: T): T =>
  typeof value === "function" ? (value as (current: T) => T)(current) : value

const withDimensions = async (image: TileImageData): Promise<TileImageData> => {
  if (image.width && image.height) return image
  const source = image.url ?? image.data
  if (!source) return image
  try {
    const loaded = await Image.loadAsync(source)
    return {
      ...image,
      width: Math.round(loaded.width * loaded.scale),
      height: Math.round(loaded.height * loaded.scale),
    }
  } catch {
    return image
  }
}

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
  setTile: Dispatch<SetStateAction<EditTile | undefined>>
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
    newButton: ValueOrUpdater<BoardButton | undefined>,
    newImage: ValueOrUpdater<TileImageData | undefined>,
  ) => {
    setTile((current) => {
      if (!current) return current
      return {
        ...current,
        button: resolveUpdater(newButton, current.button),
        image: resolveUpdater(newImage, current.image),
      }
    })
  }
  const [tab, setTab] = useState<Tab>("symbol")
  const [labelFocused, setLabelFocused] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [searchActive, setSearchActive] = useState(false)
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const labelInputRef = useRef<TextInput>(null)
  const selectionRequestRef = useRef(0)

  useEffect(() => {
    return () => {
      selectionRequestRef.current += 1
    }
  }, [])

  useLockDocumentScroll(!!button)

  useEffect(() => {
    if (Platform.OS !== "web") {
      const show = Keyboard.addListener("keyboardDidShow", () =>
        setKeyboardOpen(true),
      )
      const hide = Keyboard.addListener("keyboardDidHide", () => {
        setKeyboardOpen(false)
        setSearchActive(false)
      })
      return () => {
        show.remove()
        hide.remove()
      }
    }
    if (typeof window === "undefined") return
    const update = () => {
      resetWindowScroll()
      const height = window.visualViewport?.height ?? window.innerHeight
      setViewportHeight(height)
      const isCoarsePointer =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(pointer: coarse)").matches
      const nextKeyboardOpen =
        isCoarsePointer &&
        (height < window.innerHeight - 100 ||
          height < window.screen.height * 0.75)
      setKeyboardOpen(nextKeyboardOpen)
      if (!nextKeyboardOpen) setSearchActive(false)
    }
    const target = window.visualViewport ?? window
    target.addEventListener("resize", update)
    window.visualViewport?.addEventListener("scroll", resetWindowScroll)
    return () => {
      target.removeEventListener("resize", update)
      window.visualViewport?.removeEventListener("scroll", resetWindowScroll)
    }
  }, [])

  const selectTab = (newTab: Tab) => {
    if (newTab !== "symbol") setSearchFocused(false)
    setTab(newTab)
  }

  const handleSearchFocusChange = (focused: boolean) => {
    setSearchFocused(focused)
    if (focused) {
      setSearchActive(true)
      if (Platform.OS === "web") {
        resetWindowScroll()
        requestAnimationFrame(resetWindowScroll)
      }
    } else if (!keyboardOpen) setSearchActive(false)
  }

  const handleDismiss = () => {
    selectionRequestRef.current += 1
    setLabelFocused(false)
    setSearchFocused(false)
    setSearchActive(false)
    setKeyboardOpen(false)
    onClose()
  }

  const deleteTile = () => {
    setButton(undefined, undefined)
    ref.current?.dismiss()
  }

  const applyImageToTile = (
    targetIndex: number,
    targetButtonId: string,
    newImage: TileImageData,
    requestId: number,
  ) => {
    setTile((current) => {
      if (
        selectionRequestRef.current !== requestId ||
        !current?.button ||
        current.index !== targetIndex ||
        current.button.id !== targetButtonId
      ) {
        return current
      }
      return {
        ...current,
        image: newImage,
      }
    })
  }

  const onSelectImage = async (takePhoto: boolean) => {
    const targetIndex = tile?.index
    const targetButtonId = button?.id
    if (targetIndex === undefined || !targetButtonId) return
    const requestId = ++selectionRequestRef.current
    try {
      const newImage = await selectImage(takePhoto)
      if (newImage) {
        applyImageToTile(targetIndex, targetButtonId, newImage, requestId)
      }
    } catch (e) {
      handleError(e)
    }
  }

  const onSelectSymbol = async (symbol: TileImageData) => {
    const targetIndex = tile?.index
    const targetButtonId = button?.id
    if (targetIndex === undefined || !targetButtonId) return
    const requestId = ++selectionRequestRef.current
    try {
      const newImage = await withDimensions(await fetchSymbolData(symbol))
      applyImageToTile(targetIndex, targetButtonId, newImage, requestId)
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
  const hidePreview = searchActive && keyboardOpen

  return (
    <TrueSheet
      ref={ref}
      detents={[sheetDetent]}
      scrollable={Platform.OS !== "web"}
      onDidPresent={() => labelInputRef.current?.focus()}
      onWillDismiss={handleDismiss}
      draggable={!searchFocused}
      backgroundColor={theme.surface}
      footer={
        Platform.OS !== "web" && tab === "symbol" ?
          <SymbolSearchBar onFocusChange={handleSearchFocusChange} />
        : undefined
      }
    >
      {button && (
        <View
          style={
            Platform.OS === "web" ? { height: contentHeight } : { flex: 1 }
          }
        >
          {!hidePreview && (
            <>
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
                        setButton(
                          (current) =>
                            current ?
                              {
                                ...current,
                                label,
                                message: label,
                                semanticAction:
                                  current.semanticAction ?
                                    { ...current.semanticAction, text: label }
                                  : undefined,
                              }
                            : current,
                          (currentImage) => currentImage,
                        )
                        setSymbolSearchText(label)
                      }}
                      style={{
                        ...styles.previewInput,
                        backgroundColor: previewBackground,
                        borderColor:
                          labelFocused ? "#555555" : (
                            "rgba(128, 128, 128, 0.35)"
                          ),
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
            </>
          )}
          <View style={{ flex: 1 }}>
            {tab === "symbol" && (
              <SymbolPicker symbol={image} onSelect={onSelectSymbol} />
            )}
            {tab === "style" && (
              <TileStyleSettings
                button={button}
                setButton={(newButton) =>
                  setButton(newButton, (currentImage) => currentImage)
                }
              />
            )}
            {tab === "actions" && (
              <TileActionsSettings
                boardId={boardId}
                button={button}
                setButton={(newButton) =>
                  setButton(newButton, (currentImage) => currentImage)
                }
                deleteTile={deleteTile}
              />
            )}
          </View>
          {tab === "symbol" && Platform.OS === "web" && (
            <SymbolSearchBar onFocusChange={handleSearchFocusChange} />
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
