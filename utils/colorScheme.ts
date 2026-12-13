import { useEffect, useState } from "react"
import { Platform, useColorScheme as useRNColorScheme } from "react-native"

export function useColorScheme() {
  const rnColorScheme = useRNColorScheme()
  const nativeColorScheme =
    rnColorScheme === "unspecified" ? "light" : rnColorScheme
  const [webColorScheme, setWebColorScheme] = useState<"light" | "dark">(
    "light",
  )

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const handleChange = (e: { matches: boolean }) => {
      setWebColorScheme(e.matches ? "dark" : "light")
    }
    handleChange(mediaQuery)
    mediaQuery.addEventListener("change", handleChange)
    return () => {
      mediaQuery.removeEventListener("change", handleChange)
    }
  }, [])

  return Platform.OS === "web" ? webColorScheme : nativeColorScheme
}
