import { nanoid } from "nanoid/non-secure"
import i18n from "./i18n"
import { TileImage } from "./types"

const symbolApiOrigin = "https://symbols.sensoryapphouse.com"
const symbolSearchUrl = `${symbolApiOrigin}/api/v1/search`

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

export const searchSymbols = async (text: string): Promise<TileImage[]> => {
  if (!text) return []
  const params = new URLSearchParams({
    q: text,
    lang: i18n.language?.split(/[-_]/)[0] ?? "en",
    limit: "50",
  })
  const response = await fetch(`${symbolSearchUrl}?${params.toString()}`)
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
