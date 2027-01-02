import {
  getNotoFontFamily,
  getNotoFontStyle,
  getNotoFontWeight,
} from "../fonts"

describe("getNotoFontWeight", () => {
  it("supports only 300, 400 and 600", () => {
    expect(getNotoFontWeight("300")).toBe(300)
    expect(getNotoFontWeight("400")).toBe(400)
    expect(getNotoFontWeight()).toBe(400)
    expect(getNotoFontWeight("600")).toBe(600)
  })

  it("falls back to regular for anything else", () => {
    expect(getNotoFontWeight("500")).toBe(400)
    expect(getNotoFontWeight("bold")).toBe(400)
  })
})

describe("getNotoFontFamily", () => {
  it("uses the font file name on Android and web", () => {
    expect(getNotoFontFamily(400, "android")).toBe("NotoSans_400Regular")
    expect(getNotoFontFamily(600, "android")).toBe("NotoSans_600SemiBold")
    expect(getNotoFontFamily(400, "web")).toBe(
      '"NotoSans_400Regular", sans-serif',
    )
    expect(getNotoFontFamily(600, "web")).toBe(
      '"NotoSans_600SemiBold", sans-serif',
    )
  })

  it("uses the PostScript name on iOS", () => {
    expect(getNotoFontFamily(300, "ios")).toBe("NotoSans-Light")
    expect(getNotoFontFamily(400, "ios")).toBe("NotoSans-Regular")
    expect(getNotoFontFamily(600, "ios")).toBe("NotoSans-SemiBold")
  })
})

describe("getNotoFontStyle", () => {
  it("references the weight-specific family with normal weight on Android and web", () => {
    expect(getNotoFontStyle("600", "android")).toEqual({
      fontFamily: "NotoSans_600SemiBold",
      fontWeight: "normal",
    })
    expect(getNotoFontStyle("300", "web")).toEqual({
      fontFamily: '"NotoSans_300Light", sans-serif',
      fontWeight: "normal",
    })
  })

  it("keeps the matching weight with the PostScript family on iOS", () => {
    expect(getNotoFontStyle("300", "ios")).toEqual({
      fontFamily: "NotoSans-Light",
      fontWeight: "300",
    })
    expect(getNotoFontStyle("600", "ios")).toEqual({
      fontFamily: "NotoSans-SemiBold",
      fontWeight: "600",
    })
  })

  it("defaults to regular", () => {
    expect(getNotoFontStyle(undefined, "android")).toEqual({
      fontFamily: "NotoSans_400Regular",
      fontWeight: "normal",
    })
    expect(getNotoFontStyle(undefined, "ios")).toEqual({
      fontFamily: "NotoSans-Regular",
      fontWeight: "400",
    })
  })
})
