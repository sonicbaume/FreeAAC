import { CircleSmall } from "lucide-react-native"
import { useTranslation } from "react-i18next"
import { ICON_SIZE } from "../utils/theme"
import SheetPicker from "./SheetPicker"

type ColorValue = { value: string | undefined; labelKey: string }
const defaultColors: ColorValue[] = [
  { value: "#EB9694", labelKey: "colors.salmon" },
  { value: "#FAD0C3", labelKey: "colors.pink" },
  { value: "#FEF3BD", labelKey: "colors.cream" },
  { value: "#C1E1C5", labelKey: "colors.paleGreen" },
  { value: "#BEDADC", labelKey: "colors.lightCyan" },
  { value: "#C4DEF6", labelKey: "colors.skyBlue" },
  { value: "#BED3F3", labelKey: "colors.lightBlue" },
  { value: "#D4C4FB", labelKey: "colors.lavender" },
  { value: "#AAAAAA", labelKey: "colors.lightGray" },
  { value: "#B80000", labelKey: "colors.darkRed" },
  { value: "#DB3E00", labelKey: "colors.orangeRed" },
  { value: "#FCCB00", labelKey: "colors.yellow" },
  { value: "#008B02", labelKey: "colors.green" },
  { value: "#007B76", labelKey: "colors.teal" },
  { value: "#1273DE", labelKey: "colors.azure" },
  { value: "#004DCF", labelKey: "colors.blue" },
  { value: "#5300EB", labelKey: "colors.violet" },
  { value: "#555555", labelKey: "colors.darkGray" },
  { value: "#000000", labelKey: "colors.black" },
]

export default function ColorPicker({
  color,
  onChange,
}: {
  color: string | undefined
  onChange: (color: string | undefined) => void
}) {
  const { t } = useTranslation()
  const colors = defaultColors.map(({ value, labelKey }) => ({
    value,
    label: t(labelKey),
  }))
  const hasCurrentColor = defaultColors.find((item) => item.value === color)
  if (!hasCurrentColor)
    colors.unshift({ value: color, label: t("colors.current") })
  colors.unshift({ value: undefined, label: t("common.none") })
  const items = colors.map((color) => {
    return {
      ...color,
      icon: color.value && (
        <CircleSmall
          size={ICON_SIZE.md}
          fill={color.value}
          color={color.value}
        />
      ),
    }
  })
  return (
    <SheetPicker
      items={items}
      value={color}
      onChange={(item) => onChange(item.value)}
    />
  )
}
