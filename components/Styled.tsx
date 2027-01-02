import { forwardRef } from "react"
import {
  Pressable,
  PressableProps,
  Text as RNText,
  TextInput as RNTextInput,
  StyleProp,
  StyleSheet,
  TextProps,
  TextInputProps,
  TextStyle,
  ViewStyle,
} from "react-native"
import { getNotoFontStyle } from "../utils/fonts"
import { GAP, PADDING, RADIUS, useTheme } from "../utils/theme"

const splitFontStyle = (style?: StyleProp<TextStyle>) => {
  const flatStyle = StyleSheet.flatten(style) ?? {}
  const fontWeight = flatStyle.fontWeight
  const restStyle: TextStyle = { ...flatStyle }
  delete restStyle.fontWeight
  delete restStyle.fontFamily
  return { restStyle, fontStyle: getNotoFontStyle(fontWeight) }
}

export const Button = ({
  children,
  variant = "secondary",
  style,
  ...props
}: {
  children: React.ReactNode
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive"
  style?: StyleProp<ViewStyle>
} & PressableProps) => {
  const theme = useTheme()
  const styles = StyleSheet.create({
    button: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      padding: PADDING.md,
      borderRadius: RADIUS.md,
      gap: GAP.md,
    },
    primary: { backgroundColor: theme.primary },
    secondary: { backgroundColor: theme.secondary },
    outline: {
      backgroundColor: theme.surface,
      borderColor: theme.outlineVariant,
      borderWidth: 1,
    },
    destructive: { backgroundColor: theme.error },
    ghost: {},
  })

  return (
    <Pressable style={[styles.button, styles[variant], style]} {...props}>
      {children}
    </Pressable>
  )
}

export const Text = ({
  children,
  style,
  ...props
}: {
  children: React.ReactNode
  style?: StyleProp<TextStyle>
} & TextProps) => {
  const theme = useTheme()
  const { restStyle, fontStyle } = splitFontStyle(style)
  return (
    <RNText
      style={[{ color: theme.onSurface }, restStyle, fontStyle]}
      {...props}
    >
      {children}
    </RNText>
  )
}

export const TextInput = forwardRef<RNTextInput, TextInputProps>(
  ({ style, ...props }, ref) => {
    const { restStyle, fontStyle } = splitFontStyle(style)
    return <RNTextInput ref={ref} style={[restStyle, fontStyle]} {...props} />
  },
)

TextInput.displayName = "TextInput"
