import { Search } from "lucide-react-native"
import { Platform, StyleSheet, TextInput, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { usePagesetActions, useSymbolSearchText } from "../stores/boards"
import { FONT_SIZE, GAP, ICON_SIZE, PADDING, useTheme } from "../utils/theme"

export const symbolSearchBarHeight = 50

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

const styles = StyleSheet.create({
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
    height: symbolSearchBarHeight,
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
