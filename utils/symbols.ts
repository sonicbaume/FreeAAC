import { nanoid } from "nanoid/non-secure"
import type { SymbolGender, SymbolStyle } from "../stores/prefs"
import { defaultSymbolStyle } from "./consts"
import i18n from "./i18n"
import { TileImage } from "./types"

const symbolApiOrigin = "https://symbols.sensoryapphouse.com"
const symbolSearchUrl = `${symbolApiOrigin}/api/v1/search`

export type SymbolSearchOptions = {
  style?: SymbolStyle
  gender?: SymbolGender
  adult?: boolean
  plurals?: boolean
  page?: number
  limit?: number
  signal?: AbortSignal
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

const createAbortError = () => {
  const error = new Error("Aborted")
  error.name = "AbortError"
  return error
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? createAbortError())
      return
    }
    const onAbort = () => {
      clearTimeout(timeout)
      reject(signal?.reason ?? createAbortError())
    }
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve()
    }, ms)
    signal?.addEventListener("abort", onAbort, { once: true })
  })

const parseRetryAfter = (header: string | null | undefined) => {
  if (!header) return defaultRetryDelayMs
  const seconds = Number(header)
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000)
  const date = Date.parse(header)
  if (!Number.isNaN(date)) return Math.max(0, date - Date.now())
  return defaultRetryDelayMs
}

const fetchWithRetry = async (url: string, signal?: AbortSignal) => {
  for (let attempt = 0; ; attempt++) {
    const response = signal ? await fetch(url, { signal }) : await fetch(url)
    if (response.status === 429 && attempt < maxRateLimitRetries) {
      const retryAfter = response.headers?.get("Retry-After")
      await wait(Math.min(parseRetryAfter(retryAfter), maxRetryDelayMs), signal)
      continue
    }
    return response
  }
}

const getMimeTypeFromPath = (path: string) => {
  const ext = path.split(/[?#]/)[0].split(".").pop()?.toLowerCase()
  switch (ext) {
    case "svg":
      return "image/svg+xml"
    case "webp":
      return "image/webp"
    case "png":
      return "image/png"
    case "jpg":
    case "jpeg":
      return "image/jpeg"
    case "gif":
      return "image/gif"
    default:
      return "image/svg+xml"
  }
}

const bytesToDataUri = (bytes: Uint8Array, mimeType: string) => {
  let binary = ""
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return `data:${mimeType};base64,${btoa(binary)}`
}

const parseSvgDimensions = (svg: string) => {
  const tag = svg.match(/<svg\b[^>]*>/i)?.[0]
  if (!tag) return {}
  const width = tag.match(/\bwidth\s*=\s*["']([\d.]+)(?:px)?["']/i)
  const height = tag.match(/\bheight\s*=\s*["']([\d.]+)(?:px)?["']/i)
  if (width && height) {
    return {
      width: Math.round(Number(width[1])),
      height: Math.round(Number(height[1])),
    }
  }
  const viewBox = tag.match(
    /\bviewBox\s*=\s*["']\s*[-\d.]+[,\s]+[-\d.]+[,\s]+([-\d.]+)[,\s]+([-\d.]+)\s*["']/i,
  )
  if (viewBox) {
    return {
      width: Math.round(Number(viewBox[1])),
      height: Math.round(Number(viewBox[2])),
    }
  }
  return {}
}

export const fetchSymbolData = async (image: TileImage): Promise<TileImage> => {
  if (image.data) return image
  if (!image.url) return image
  if (image.url.startsWith("data:")) {
    return { ...image, data: image.url, data_url: undefined, url: undefined }
  }
  const response = await fetchWithRetry(image.url)
  if (!response.ok) throw new Error(i18n.t("errors.failedToFetchSymbols"))
  const contentType = response.headers
    ?.get?.("content-type")
    ?.split(";")[0]
    ?.trim()
  const mimeType =
    contentType?.startsWith("image/") ?
      contentType
    : getMimeTypeFromPath(image.path ?? image.url)
  const bytes = new Uint8Array(await response.arrayBuffer())
  const dimensions =
    mimeType === "image/svg+xml" ?
      parseSvgDimensions(new TextDecoder().decode(bytes))
    : {}
  return {
    ...image,
    content_type: mimeType,
    data: bytesToDataUri(bytes, mimeType),
    data_url: undefined,
    url: undefined,
    width: dimensions.width ?? image.width,
    height: dimensions.height ?? image.height,
  }
}

export const searchSymbols = async (
  text: string,
  options: SymbolSearchOptions = {},
): Promise<TileImage[]> => {
  if (!text.trim()) return []
  const {
    style = defaultSymbolStyle,
    gender = "all",
    adult = false,
    plurals = true,
    page = 1,
    limit = 50,
    signal,
  } = options
  const params = new URLSearchParams({
    q: text,
    lang: i18n.language?.split(/[-_]/)[0] ?? "en",
    limit: String(limit),
    page: String(page),
    style,
    plurals: String(plurals),
    adult: String(adult),
  })
  if (gender !== "all") params.set("gender", gender)
  const url = `${symbolSearchUrl}?${params.toString()}`
  const response = await fetchWithRetry(url, signal)
  if (!response.ok) throw new Error(i18n.t("errors.failedToFetchSymbols"))
  const data = (await response.json()) as SymbolSearchResponse
  return (data.results ?? []).map((item) => {
    const url = toAbsoluteUrl(item.svgUrl)
    return {
      id: nanoid(),
      content_type: getMimeTypeFromPath(item.path),
      data_url: url,
      path: item.path.split("/").at(-1) ?? "",
      url,
    }
  })
}
