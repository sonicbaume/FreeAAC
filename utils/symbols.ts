import { nanoid } from "nanoid/non-secure"
import type { SymbolGender, SymbolStyle } from "../stores/prefs"
import i18n from "./i18n"
import { TileImage } from "./types"

const symbolApiOrigin = "https://symbols.sensoryapphouse.com"
const symbolSearchUrl = `${symbolApiOrigin}/api/v1/search`

export type SymbolSearchOptions = {
  style?: SymbolStyle
  gender?: SymbolGender
  adult?: boolean
}
const defaultRetryDelayMs = 1000
const maxRetryDelayMs = 10_000
const maxRateLimitRetries = 2

type SymbolSearchResponse = {
  results: SymbolSearchResult[]
}

type SymbolSearchResult = {
  id: string
  path: string
  name: string
  localizedName: string
  category: string
  localizedCategory: string
  collection: string
  sourceCollection: string
  availableIn: string[]
  mtime: string | null
  svgUrl: string
}

const toAbsoluteUrl = (url: string) => {
  if (url.startsWith("http://") || url.startsWith("https://")) return url
  return `${symbolApiOrigin}${url.startsWith("/") ? "" : "/"}${url}`
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

const parseRetryAfter = (header: string | null | undefined) => {
  if (!header) return defaultRetryDelayMs
  const seconds = Number(header)
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000)
  const date = Date.parse(header)
  if (!Number.isNaN(date)) return Math.max(0, date - Date.now())
  return defaultRetryDelayMs
}

export const searchSymbols = async (
  text: string,
  options: SymbolSearchOptions = {},
): Promise<TileImage[]> => {
  if (!text) return []
  const { style = "all", gender = "all", adult = false } = options
  const params = new URLSearchParams({
    q: text,
    lang: i18n.language?.split(/[-_]/)[0] ?? "en",
    limit: "50",
    style,
    gender,
    adult: String(adult),
  })
  const url = `${symbolSearchUrl}?${params.toString()}`
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url)
    if (response.status === 429 && attempt < maxRateLimitRetries) {
      const retryAfter = response.headers?.get("Retry-After")
      await wait(Math.min(parseRetryAfter(retryAfter), maxRetryDelayMs))
      continue
    }
    if (!response.ok) throw new Error(i18n.t("errors.failedToFetchSymbols"))
    const data = (await response.json()) as SymbolSearchResponse
    return (data.results ?? []).map((item) => {
      const url = toAbsoluteUrl(item.svgUrl)
      return {
        id: nanoid(),
        content_type: "image/svg+xml",
        data_url: url,
        path: item.path.split("/").at(-1) ?? "",
        url,
      }
    })
  }
}
