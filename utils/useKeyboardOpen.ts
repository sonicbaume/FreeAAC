import { useEffect, useRef, useState } from "react"
import { Keyboard, Platform } from "react-native"
import { resetWindowScroll } from "./useLockDocumentScroll"

export const useKeyboardOpen = (
  fallbackViewportHeight: number,
  onKeyboardClose?: () => void,
) => {
  const [viewportHeight, setViewportHeight] = useState(() =>
    (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.visualViewport
    ) ?
      window.visualViewport.height
    : fallbackViewportHeight,
  )
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false)
  const viewportBaselineRef = useRef<{ width: number; height: number } | null>(
    null,
  )
  const isKeyboardOpenRef = useRef(false)
  const onKeyboardCloseRef = useRef(onKeyboardClose)

  useEffect(() => {
    onKeyboardCloseRef.current = onKeyboardClose
  }, [onKeyboardClose])

  useEffect(() => {
    if (Platform.OS !== "web") {
      const show = Keyboard.addListener("keyboardDidShow", () => {
        isKeyboardOpenRef.current = true
        setIsKeyboardOpen(true)
      })
      const hide = Keyboard.addListener("keyboardDidHide", () => {
        isKeyboardOpenRef.current = false
        setIsKeyboardOpen(false)
        onKeyboardCloseRef.current?.()
      })
      return () => {
        show.remove()
        hide.remove()
      }
    }
    if (typeof window === "undefined") return
    const update = () => {
      resetWindowScroll()
      const height = window.visualViewport?.height ?? window.innerHeight
      const width = window.visualViewport?.width ?? window.innerWidth
      setViewportHeight(height)
      const baseline = viewportBaselineRef.current
      if (
        !baseline ||
        Math.abs(width - baseline.width) > 50 ||
        height > baseline.height
      ) {
        viewportBaselineRef.current = { width, height }
      }
      const baselineHeight = viewportBaselineRef.current?.height ?? height
      const isCoarsePointer =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(pointer: coarse)").matches
      const nextKeyboardOpen = isCoarsePointer && height < baselineHeight * 0.75
      if (isKeyboardOpenRef.current && !nextKeyboardOpen) {
        onKeyboardCloseRef.current?.()
      }
      isKeyboardOpenRef.current = nextKeyboardOpen
      setIsKeyboardOpen(nextKeyboardOpen)
    }
    const target = window.visualViewport ?? window
    target.addEventListener("resize", update)
    window.visualViewport?.addEventListener("scroll", resetWindowScroll)
    return () => {
      target.removeEventListener("resize", update)
      window.visualViewport?.removeEventListener("scroll", resetWindowScroll)
    }
  }, [])

  return { isKeyboardOpen, viewportHeight }
}
