import { useInfiniteQuery } from "@tanstack/react-query"
import { Image } from "expo-image"
import { Search } from "lucide-react-native"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { usePagesetActions, useSymbolSearchText } from "../stores/boards"
import {
  useSymbolAdult,
  useSymbolGender,
  useSymbolStyle,
} from "../stores/prefs"
import { searchSymbols } from "../utils/symbols"
import { FONT_SIZE, GAP, ICON_SIZE, PADDING, useTheme } from "../utils/theme"
import { TileImage } from "../utils/types"
import { Text } from "./Styled"

const searchBarHeight = 50
const symbolPageSize = 25
const touchScrollStyle =
  Platform.OS === "web" ?
    ({ touchAction: "pan-y" } as unknown as ViewStyle)
  : {}

export const SymbolSearchBar = ({
  onFocusChange,
}: {
  onFocusChange?: (focused: boolean) => void
}) => {
  const theme = useTheme()
  const insets = useSafeAreaInsets()
  const bottomInset = Platform.OS === "web" ? 0 : insets.bottom
  const symbolSearchText = useSymbolSearchText()
  const { setSymbolSearchText } = usePagesetActions()
  return (
    <View
      style={{
        ...styles.searchBarContainer,
        paddingBottom: bottomInset,
        backgroundColor: theme.surface,
        borderTopColor: theme.outline,
      }}
    >
      <View style={{ ...styles.searchBar, backgroundColor: theme.surface }}>
        <Search
          size={ICON_SIZE.md}
          style={styles.inputIcon}
          color={theme.onSurface}
        />
        <TextInput
          value={symbolSearchText}
          onFocus={() => onFocusChange?.(true)}
          onBlur={() => onFocusChange?.(false)}
          onChangeText={setSymbolSearchText}
          style={{
            ...styles.input,
            paddingLeft: 40,
            color: theme.onSurface,
          }}
        />
      </View>
    </View>
  )
}

export default function SymbolPicker({
  onSelect,
  symbol,
}: {
  symbol: TileImage | undefined
  onSelect: (symbol: TileImage) => void
}) {
  const theme = useTheme()
  const { t, i18n } = useTranslation()
  const searchText = useSymbolSearchText()
  const symbolStyle = useSymbolStyle()
  const symbolGender = useSymbolGender()
  const symbolAdult = useSymbolAdult()
  const [debouncedSearchText, setDebouncedSearchText] = useState(searchText)
  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearchText(searchText), 300)
    return () => clearTimeout(timeout)
  }, [searchText])
  const {
    data,
    error,
    isLoading,
    isPending,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [
      "symbols",
      debouncedSearchText,
      i18n.language,
      symbolStyle,
      symbolGender,
      symbolAdult,
    ],
    queryFn: ({ pageParam, signal }) =>
      searchSymbols(debouncedSearchText, {
        style: symbolStyle,
        gender: symbolGender,
        adult: symbolAdult,
        page: pageParam,
        limit: symbolPageSize,
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === symbolPageSize ? pages.length + 1 : undefined,
    enabled: debouncedSearchText.trim().length > 0,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
  const results = data?.pages.flat() ?? []
  const insets = useSafeAreaInsets()
  const bottomInset = Platform.OS === "web" ? 0 : insets.bottom
  const hasScrolledRef = useRef(false)
  const fetchingNextPageRef = useRef(false)
  useEffect(() => {
    hasScrolledRef.current = false
  }, [
    debouncedSearchText,
    i18n.language,
    symbolStyle,
    symbolGender,
    symbolAdult,
  ])

  return (
    <FlatList
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, ...touchScrollStyle }}
      contentContainerStyle={[
        styles.symbolList,
        {
          paddingBottom:
            PADDING.xl +
            (Platform.OS === "web" ? 0 : searchBarHeight + bottomInset),
        },
      ]}
      columnWrapperStyle={styles.symbolRow}
      data={results}
      numColumns={5}
      keyExtractor={(item) => item.id}
      scrollEventThrottle={16}
      onScroll={(event) => {
        if (event.nativeEvent.contentOffset.y > 0) hasScrolledRef.current = true
      }}
      renderItem={({ item: s }) => {
        const selected =
          symbol && (s.id === symbol.id || (s.url && s.url === symbol.url))
        return (
          <Pressable
            onPress={() => {
              Keyboard.dismiss()
              onSelect(s)
            }}
            style={[
              styles.symbolButton,
              selected && {
                ...styles.selectedSymbol,
                outlineColor: theme.onSurface,
              },
            ]}
          >
            <Image
              source={s.url ?? s.data ?? s.data_url}
              style={styles.symbol}
              cachePolicy="memory"
            />
          </Pressable>
        )
      }}
      onEndReached={() => {
        if (
          !hasScrolledRef.current ||
          !hasNextPage ||
          isFetchingNextPage ||
          fetchingNextPageRef.current
        )
          return
        fetchingNextPageRef.current = true
        void fetchNextPage().finally(() => {
          fetchingNextPageRef.current = false
        })
      }}
      onEndReachedThreshold={0.1}
      ListHeaderComponent={
        error ?
          <Text style={styles.symbolAlert}>
            {t("symbols.error", { error: String(error) })}
          </Text>
        : undefined
      }
      ListEmptyComponent={
        isLoading ?
          <ActivityIndicator
            style={styles.symbolAlert}
            size="large"
            color={theme.onSurface}
          />
        : !isPending && !error && debouncedSearchText.trim().length > 0 ?
          <Text style={styles.symbolAlert}>{t("symbols.noResults")}</Text>
        : undefined
      }
      ListFooterComponent={
        isFetchingNextPage ?
          <ActivityIndicator
            style={styles.symbolAlert}
            size="large"
            color={theme.onSurface}
          />
        : undefined
      }
    />
  )
}

const styles = StyleSheet.create({
  symbol: {
    width: "100%",
    height: "100%",
  },
  symbolButton: {
    flex: 1,
    maxWidth: 100,
    aspectRatio: 1,
  },
  symbolAlert: {
    marginTop: PADDING.xxl,
    textAlign: "center",
  },
  symbolList: {
    padding: PADDING.xl,
    paddingBottom: PADDING.xl + (Platform.OS === "web" ? 0 : searchBarHeight),
    gap: GAP.lg,
    flexGrow: 1,
  },
  symbolRow: {
    justifyContent: "center",
    gap: GAP.lg,
  },
  selectedSymbol: {
    outlineWidth: 2,
    outlineStyle: "solid",
    zIndex: 1,
    boxShadow: "1px 1px 10px black",
  },
  searchBarContainer: {
    flexDirection: "row",
    borderTopWidth: 1,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: GAP.lg,
    height: searchBarHeight,
  },
  input: {
    flex: 1,
    paddingLeft: GAP.lg + PADDING.xxl,
    paddingVertical: PADDING.lg,
    fontSize: FONT_SIZE.lg,
  },
  inputIcon: {
    position: "absolute",
    left: GAP.lg,
  },
})
