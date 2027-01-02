import { NotoSans_300Light } from "@expo-google-fonts/noto-sans/300Light"
import { NotoSans_400Regular } from "@expo-google-fonts/noto-sans/400Regular"
import { NotoSans_600SemiBold } from "@expo-google-fonts/noto-sans/600SemiBold"
import { useFonts } from "expo-font"

// Native builds embed these fonts with the expo-font config plugin, so only
// web needs to load them at runtime. The family keys match the Android/web
// family names in utils/fonts.ts. See utils/useAppFonts.native.ts.
export const useAppFonts = (): [boolean, Error | null] =>
  useFonts({
    NotoSans_300Light,
    NotoSans_400Regular,
    NotoSans_600SemiBold,
  })
