import { createElement } from "react"
import {
  ErrorToast,
  InfoToast,
  SuccessToast,
  ToastConfig,
  ToastConfigParams,
} from "react-native-toast-message"
import { getNotoFontStyle } from "./fonts"

const stylesFor = (props: ToastConfigParams<unknown>) => ({
  ...props,
  text1Style: [props.text1Style, getNotoFontStyle("600")],
  text2Style: [props.text2Style, getNotoFontStyle("400")],
})

function SuccessToastRenderer(props: ToastConfigParams<unknown>) {
  return createElement(SuccessToast, stylesFor(props))
}

function ErrorToastRenderer(props: ToastConfigParams<unknown>) {
  return createElement(ErrorToast, stylesFor(props))
}

function InfoToastRenderer(props: ToastConfigParams<unknown>) {
  return createElement(InfoToast, stylesFor(props))
}

export const toastConfig: ToastConfig = {
  success: SuccessToastRenderer,
  error: ErrorToastRenderer,
  info: InfoToastRenderer,
}
