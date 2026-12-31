/**
 * Prevents iOS Safari from scrolling/panning the page when the keyboard opens
 * while a modal sheet is open. Without this, the fixed sheet can shift upward
 * and leave part of the UI off-screen; we pin the document to the viewport and
 * reset any visual-viewport scroll until the sheet closes.
 */
import { useEffect } from "react"
import { Platform } from "react-native"

const resetWindowScroll = () => {
  if (typeof window === "undefined") return
  if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0)
}

const bodyStyleKeys = [
  "position",
  "top",
  "right",
  "bottom",
  "left",
  "width",
  "height",
  "overflow",
] as const

export const useLockDocumentScroll = (locked: boolean) => {
  useEffect(() => {
    if (Platform.OS !== "web" || !locked || typeof document === "undefined") {
      return
    }
    const body = document.body
    const html = document.documentElement
    const previousBodyStyles = bodyStyleKeys.map((key) => body.style[key])
    const previousHtmlOverflow = html.style.overflow

    body.style.position = "fixed"
    body.style.top = "0"
    body.style.right = "0"
    body.style.bottom = "0"
    body.style.left = "0"
    body.style.width = "100%"
    body.style.height = "100%"
    body.style.overflow = "hidden"
    html.style.overflow = "hidden"
    resetWindowScroll()
    window.visualViewport?.addEventListener("scroll", resetWindowScroll)
    window.visualViewport?.addEventListener("resize", resetWindowScroll)

    return () => {
      window.visualViewport?.removeEventListener("scroll", resetWindowScroll)
      window.visualViewport?.removeEventListener("resize", resetWindowScroll)
      bodyStyleKeys.forEach((key, index) => {
        body.style[key] = previousBodyStyles[index]
      })
      html.style.overflow = previousHtmlOverflow
    }
  }, [locked])
}
