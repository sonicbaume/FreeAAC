import { Platform, TextStyle } from "react-native"

export type NotoFontWeight = 300 | 400 | 600

export type NotoFontStyle = {
  fontFamily: string
  fontWeight: "normal" | "300" | "400" | "600"
}

// Keep these family names in sync with the TTF files referenced by the
// expo-font config plugin in app.json (`fonts` array).
// Android / web use the font file name as the family name; iOS uses the
// PostScript name embedded in the font file.
const androidFontFamilies: Record<NotoFontWeight, string> = {
  300: "NotoSans_300Light",
  400: "NotoSans_400Regular",
  600: "NotoSans_600SemiBold",
}

const iosFontFamilies: Record<NotoFontWeight, string> = {
  300: "NotoSans-Light",
  400: "NotoSans-Regular",
  600: "NotoSans-SemiBold",
}

export const getNotoFontWeight = (
  weight?: TextStyle["fontWeight"],
): NotoFontWeight => {
  if (weight === "300") return 300
  if (weight === "600") return 600
  return 400
}

export const getNotoFontFamily = (
  weight: NotoFontWeight,
  platform: typeof Platform.OS = Platform.OS,
) => {
  if (platform === "ios") return iosFontFamilies[weight]
  const family = androidFontFamilies[weight]
  // Native systems fall back to their system fonts for unsupported glyphs
  // (e.g. CJK); on web we need to list a fallback in the CSS font stack too.
  return platform === "web" ? `"${family}", sans-serif` : family
}

export const getNotoFontStyle = (
  weight?: TextStyle["fontWeight"],
  platform: typeof Platform.OS = Platform.OS,
): NotoFontStyle => {
  const resolved = getNotoFontWeight(weight)
  return {
    fontFamily: getNotoFontFamily(resolved, platform),
    // On iOS the PostScript family name already identifies the weight; keep
    // the matching weight so React Native's font lookup picks that face.
    // On Android/web a single weight-specific asset is referenced, so force
    // `normal` to avoid synthetic bolding or `_bold` asset lookup.
    fontWeight:
      platform === "ios" ?
        (String(resolved) as NotoFontStyle["fontWeight"])
      : "normal",
  }
}
