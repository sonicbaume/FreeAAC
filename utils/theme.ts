import { createContext, useContext } from "react"

export const themeIds = [
  "neutral",
  "natural",
  "warm",
  "cool",
  "berry",
  "indigo",
  "highContrast",
] as const
export type ThemeId = (typeof themeIds)[number]

export type ColorMode = "light" | "dark"

export type ThemeColors = {
  primary: string
  onPrimary: string
  secondary: string
  onSecondary: string
  secondaryContainer: string
  secondaryFixed: string
  error: string
  onError: string
  background: string
  surface: string
  surfaceContainer: string
  onSurface: string
  onSurfaceVariant: string
  outline: string
  outlineVariant: string
}

export type Theme = ThemeColors & {
  isDark: boolean
}

const makeTheme = (isDark: boolean, colors: ThemeColors): Theme => ({
  isDark,
  ...colors,
})

export const defaultThemeId: ThemeId = "neutral"

export const themes: Record<ThemeId, Record<ColorMode, Theme>> = {
  neutral: {
    light: makeTheme(false, {
      primary: "#4A5568",
      onPrimary: "#FFFFFF",
      secondary: "#6B7280",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#E5E7EB",
      secondaryFixed: "#FFFFFF",
      error: "#B42318",
      onError: "#FFFFFF",
      background: "#F7F7F8",
      surface: "#FFFFFF",
      surfaceContainer: "#ECEDF0",
      onSurface: "#181A1F",
      onSurfaceVariant: "#555B66",
      outline: "#8A909B",
      outlineVariant: "#D5D8DE",
    }),
    dark: makeTheme(true, {
      primary: "#9EC5F7",
      onPrimary: "#0B1A2B",
      secondary: "#4B5563",
      onSecondary: "#F9FAFB",
      secondaryContainer: "#333B46",
      secondaryFixed: "#F9FAFB",
      error: "#FF8A80",
      onError: "#3A0905",
      background: "#121417",
      surface: "#1B1E23",
      surfaceContainer: "#252A31",
      onSurface: "#F3F5F7",
      onSurfaceVariant: "#AEB6C2",
      outline: "#8B94A2",
      outlineVariant: "#3B424D",
    }),
  },
  natural: {
    light: makeTheme(false, {
      primary: "#3F6B3A",
      onPrimary: "#FFFFFF",
      secondary: "#7A6242",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#DCE5D4",
      secondaryFixed: "#FFFFFF",
      error: "#A23B2A",
      onError: "#FFFFFF",
      background: "#F3F5EF",
      surface: "#FBFCF8",
      surfaceContainer: "#E4EBDD",
      onSurface: "#1F2A1B",
      onSurfaceVariant: "#55634E",
      outline: "#7A8B70",
      outlineVariant: "#C8D3C0",
    }),
    dark: makeTheme(true, {
      primary: "#9ACB92",
      onPrimary: "#0C2610",
      secondary: "#7A6242",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#334235",
      secondaryFixed: "#EAF2E6",
      error: "#FFB4A8",
      onError: "#3A0905",
      background: "#131A15",
      surface: "#1A241C",
      surfaceContainer: "#243027",
      onSurface: "#EAF2E6",
      onSurfaceVariant: "#B1C2AA",
      outline: "#83967B",
      outlineVariant: "#3A4B3B",
    }),
  },
  warm: {
    light: makeTheme(false, {
      primary: "#A94B25",
      onPrimary: "#FFFFFF",
      secondary: "#7A5C45",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#EEDCCB",
      secondaryFixed: "#FFFDF9",
      error: "#A6261E",
      onError: "#FFFFFF",
      background: "#FBF5EF",
      surface: "#FFFDF9",
      surfaceContainer: "#F3E4D7",
      onSurface: "#2E1F16",
      onSurfaceVariant: "#6E5544",
      outline: "#967863",
      outlineVariant: "#E1C9B7",
    }),
    dark: makeTheme(true, {
      primary: "#F2B38A",
      onPrimary: "#3A1B0A",
      secondary: "#8A4B2A",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#463225",
      secondaryFixed: "#FFF7F0",
      error: "#FFB4AB",
      onError: "#3A0905",
      background: "#1B1410",
      surface: "#241B15",
      surfaceContainer: "#30241C",
      onSurface: "#F8EDE4",
      onSurfaceVariant: "#D0B7A6",
      outline: "#A48976",
      outlineVariant: "#4D3B2F",
    }),
  },
  cool: {
    light: makeTheme(false, {
      primary: "#1F5E7A",
      onPrimary: "#FFFFFF",
      secondary: "#4C6B78",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#D3E4EC",
      secondaryFixed: "#FFFFFF",
      error: "#A03131",
      onError: "#FFFFFF",
      background: "#EEF4F7",
      surface: "#FBFDFE",
      surfaceContainer: "#DDEAF1",
      onSurface: "#12212B",
      onSurfaceVariant: "#4A5F6D",
      outline: "#708796",
      outlineVariant: "#BFD2DD",
    }),
    dark: makeTheme(true, {
      primary: "#8CCCEB",
      onPrimary: "#072532",
      secondary: "#3F6B7D",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#273D4A",
      secondaryFixed: "#EFF8FC",
      error: "#FFB4AB",
      onError: "#3B0905",
      background: "#0E171E",
      surface: "#14212A",
      surfaceContainer: "#1D2E3A",
      onSurface: "#E8F3F8",
      onSurfaceVariant: "#AFC5D2",
      outline: "#7E97A6",
      outlineVariant: "#344B59",
    }),
  },
  berry: {
    light: makeTheme(false, {
      primary: "#7A2E5D",
      onPrimary: "#FFFFFF",
      secondary: "#8B5A76",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#EAD6E3",
      secondaryFixed: "#FFFFFF",
      error: "#A1263D",
      onError: "#FFFFFF",
      background: "#F9F1F6",
      surface: "#FFFBFD",
      surfaceContainer: "#F1E1EC",
      onSurface: "#2B1826",
      onSurfaceVariant: "#685064",
      outline: "#947B8F",
      outlineVariant: "#E3CAD9",
    }),
    dark: makeTheme(true, {
      primary: "#E8A6CD",
      onPrimary: "#3B0A25",
      secondary: "#7E4564",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#422B3B",
      secondaryFixed: "#FFF7FC",
      error: "#FFB4AB",
      onError: "#3B0905",
      background: "#1A1118",
      surface: "#241820",
      surfaceContainer: "#32212E",
      onSurface: "#F8ECF4",
      onSurfaceVariant: "#D2B5C8",
      outline: "#A4859B",
      outlineVariant: "#4C3445",
    }),
  },
  indigo: {
    light: makeTheme(false, {
      primary: "#3949AB",
      onPrimary: "#FFFFFF",
      secondary: "#4A5899",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#DDE0F4",
      secondaryFixed: "#FFFFFF",
      error: "#B3261E",
      onError: "#FFFFFF",
      background: "#F2F3FA",
      surface: "#FCFCFF",
      surfaceContainer: "#E5E7F5",
      onSurface: "#181A2E",
      onSurfaceVariant: "#555A78",
      outline: "#858AA8",
      outlineVariant: "#C9CDE3",
    }),
    dark: makeTheme(true, {
      primary: "#9AA8FF",
      onPrimary: "#111A4A",
      secondary: "#4E5A99",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#2A3257",
      secondaryFixed: "#F5F6FF",
      error: "#FFB4AB",
      onError: "#3B0905",
      background: "#0B0E1F",
      surface: "#12162B",
      surfaceContainer: "#1D2340",
      onSurface: "#EEF0FF",
      onSurfaceVariant: "#B0B8DB",
      outline: "#858FB8",
      outlineVariant: "#333C60",
    }),
  },
  highContrast: {
    light: makeTheme(false, {
      primary: "#000000",
      onPrimary: "#FFFFFF",
      secondary: "#000000",
      onSecondary: "#FFFFFF",
      secondaryContainer: "#767676",
      secondaryFixed: "#FFFFFF",
      error: "#B00020",
      onError: "#FFFFFF",
      background: "#FFFFFF",
      surface: "#FFFFFF",
      surfaceContainer: "#F2F2F2",
      onSurface: "#000000",
      onSurfaceVariant: "#1A1A1A",
      outline: "#000000",
      outlineVariant: "#000000",
    }),
    dark: makeTheme(true, {
      primary: "#FFFFFF",
      onPrimary: "#000000",
      secondary: "#FFD600",
      onSecondary: "#000000",
      secondaryContainer: "#9E9E9E",
      secondaryFixed: "#000000",
      error: "#FF6E6E",
      onError: "#000000",
      background: "#000000",
      surface: "#000000",
      surfaceContainer: "#1A1A1A",
      onSurface: "#FFFFFF",
      onSurfaceVariant: "#E8E8E8",
      outline: "#FFFFFF",
      outlineVariant: "#FFFFFF",
    }),
  },
}

export const ThemeContext = createContext(themes[defaultThemeId].light)

export const useTheme = () => useContext(ThemeContext)

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const

export const PADDING = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 18,
  xxl: 24,
} as const

export const GAP = {
  xs: 4,
  md: 8,
  lg: 12,
  xl: 18,
  xxl: 32,
} as const

export const FONT_SIZE = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 30,
} as const

export const FONT_WEIGHT = {
  regular: "normal",
  medium: "500",
  bold: "bold",
  light: "light",
  semi: "600",
} as const

export const RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 20,
  round: 9999,
} as const

export const ICON_SIZE = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  xxl: 64,
} as const

export const MAX_WIDTH = 600 as const
export const HEADER_HEIGHT = 72 as const
