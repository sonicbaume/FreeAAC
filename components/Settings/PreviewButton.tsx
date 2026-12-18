import { useTtsStatus } from "@/components/AudioProvider"
import { useSpeechOptions } from "@/stores/prefs"
import { ICON_SIZE, useTheme } from "@/utils/theme"
import { LucideIcon, Volume2 } from "lucide-react-native"
import { Button } from "../Styled"

export default function PreviewButton({
  onPress,
  icon = Volume2,
}: {
  onPress: () => void
  icon?: LucideIcon
}) {
  const theme = useTheme()
  const speechOptions = useSpeechOptions()
  const ttsStatus = useTtsStatus()
  const canPreview =
    speechOptions.engine === "device" ||
    (ttsStatus.isReady &&
      (speechOptions.engine !== "cloned" || speechOptions.voice !== undefined))

  const Icon = icon
  return (
    <Button variant="secondary" disabled={!canPreview} onPress={onPress}>
      <Icon size={ICON_SIZE.md} color={theme.onSecondary} />
    </Button>
  )
}
