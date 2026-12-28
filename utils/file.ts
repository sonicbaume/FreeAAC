import { HistoryEntry } from "@willwade/aac-processors/analytics"
import {
  AACPage,
  AACSemanticIntent,
  AACTree,
  getProcessor,
  ObfProcessor,
  SnapProcessor,
} from "@willwade/aac-processors/browser"
import { OblUtil } from "@willwade/aac-processors/metrics"
import * as DocumentPicker from "expo-document-picker"
import { Paths } from "expo-file-system"
import { ImageManipulator, SaveFormat } from "expo-image-manipulator"
import {
  ImagePickerOptions,
  launchCameraAsync,
  launchImageLibraryAsync,
} from "expo-image-picker"
import { fetch } from "expo/fetch"
import { nanoid } from "nanoid/non-secure"
import { PageItem } from "../stores/boards"
import { ImageFormat, usePrefsStore } from "../stores/prefs"
import { preloadTreeImages } from "./cache"
import i18n from "./i18n"
import { appName, RESIZE_COMPRESS } from "./consts"
import { ensureValidBoardRoot } from "./boards"
import { sqliteAdapter } from "./sqlite"
import {
  getFileFromDocument,
  getFileSize,
  isDirectory,
  listDir,
  loadFile,
  mkDir,
  mkTempDir,
  pathExists,
  removePath,
  saveFile,
  saveFileAs,
  saveObjectAs,
} from "./io"
import { BoardPage, BoardTree, TileImage } from "./types"
import { uuid } from "./uuid"

type ObfManifest = {
  format?: string
  root?: string
  paths?: {
    boards?: { [key: string]: string }
    images?: { [key: string]: string }
    sounds?: { [key: string]: string }
  }
}

const cachedPages: Record<string, BoardPage> = {}

const fileAdapter = {
  readBinaryFromInput: async (
    input: string | Buffer | ArrayBuffer | Uint8Array,
  ): Promise<Uint8Array> => {
    if (typeof input === "string") {
      return await loadFile(input)
    } else if (input instanceof ArrayBuffer) {
      return new Uint8Array(input)
    } else {
      return input
    }
  },
  readTextFromInput: async (
    input: string | Buffer | ArrayBuffer | Uint8Array,
    encoding: BufferEncoding = "utf-8",
  ): Promise<string> => {
    if (typeof input === "string") {
      const data = await loadFile(input)
      return new TextDecoder(encoding).decode(data)
    } else if (typeof Buffer !== "undefined" && Buffer.isBuffer(input)) {
      return input.toString(encoding)
    } else {
      return new TextDecoder(encoding).decode(input)
    }
  },
  writeBinaryToPath: async (
    outputPath: string,
    data: Uint8Array,
  ): Promise<void> => {
    await saveFile(outputPath, data)
  },
  writeTextToPath: async (outputPath: string, text: string): Promise<void> => {
    await saveFile(outputPath, new TextEncoder().encode(text))
  },
  pathExists,
  isDirectory,
  getFileSize,
  mkDir,
  listDir,
  removePath,
  mkTempDir,
  join: (...pathParts: string[]): string => Paths.join(...pathParts),
  dirname: (path: string): string => Paths.dirname(path),
  basename: (path: string, suffix?: string): string =>
    Paths.basename(path, suffix),
}

export const getFileExt = (name: string): string => {
  const ext = name.split(".").pop()
  return ext ? `${ext.toLowerCase()}` : ""
}

const getBoardExt = (name: string): string =>
  name.toLowerCase().endsWith(".sub.zip") ? "sub.zip" : getFileExt(name)

export const getFileType = (ext: string): { mimeType: string; UTI: string } => {
  switch (ext) {
    case "json":
    case "obf":
    case "obl":
    case "grd":
      return { mimeType: "application/json", UTI: "public.json" }
    case "obz":
    case "gridset":
    case "spb":
    case "sps":
      return { mimeType: "application/zip", UTI: "public.zip-archive" }
    case "dot":
      return { mimeType: "text/vnd.graphviz", UTI: "public.data" }
    case "opml":
      return { mimeType: "application/xml", UTI: "public.xml" }
    case "ce":
      return { mimeType: "application/octet-stream", UTI: "public.data" }
    case "plist":
      return { mimeType: "application/x-plist", UTI: "com.apple.property-list" }
    default:
      throw new Error(i18n.t("errors.unknownFileExtension", { ext }))
  }
}

type ProcessedBoard = {
  id: string
  name: string
  pages: PageItem[]
  rootPage: string
}

const processImportedBoard = async (
  tree: BoardTree,
): Promise<ProcessedBoard> => {
  const id = uuid()
  await saveBoard(id, tree)

  const manifest = await loadManifest(id)
  if (!manifest.root) throw new Error(i18n.t("errors.noRootPageInManifest"))
  const name = tree.metadata?.name ?? i18n.t("boards.untitledBoard")
  const rootPageTree = await loadPage(id, manifest.root)
  const rootPage = rootPageTree.id

  const pages = Object.entries<BoardPage>(tree.pages).map(([id, page]) => {
    if (!manifest.paths?.boards)
      throw new Error(i18n.t("errors.couldNotFindBoardsInManifest"))
    return {
      id,
      name: page.name,
      path: manifest.paths.boards[id],
    }
  })

  return { id, name, pages, rootPage }
}

export const importBoardFile = async (): Promise<
  ProcessedBoard | undefined
> => {
  const result = await DocumentPicker.getDocumentAsync({
    copyToCacheDirectory: true,
  })

  const asset = result.assets?.at(0)
  if (!asset) return undefined

  const file = getFileFromDocument(asset)
  const data = await file.bytes()
  const ext = getBoardExt(asset.name)
  const tree = await loadBoard(data, ext)

  return processImportedBoard(tree)
}

export const importBoard = async (url: string): Promise<ProcessedBoard> => {
  const ext = getBoardExt(url.split("/").slice(-1)[0])
  const response = await fetch(url)
  const data = await response.bytes()
  const tree = await loadBoard(data, ext)

  return processImportedBoard(tree)
}

export const importPrefsFile = async (): Promise<unknown> => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
    })
    const asset = result.assets?.at(0)
    if (!asset) return undefined
    const file = getFileFromDocument(asset)
    const text = await file.text()
    return JSON.parse(text)
  } catch (e: unknown) {
    console.error("Error importing prefs file:", e)
    return undefined
  }
}

const imageFormatDetails = {
  webp: {
    saveFormat: SaveFormat.WEBP,
    mimeType: "image/webp",
    extension: "webp",
  },
  jpeg: {
    saveFormat: SaveFormat.JPEG,
    mimeType: "image/jpeg",
    extension: "jpg",
  },
  png: { saveFormat: SaveFormat.PNG, mimeType: "image/png", extension: "png" },
} as const

export const getResizeDimensions = (
  width: number,
  height: number,
  maxLength: number,
) => {
  const longest = Math.max(width, height)
  if (longest <= maxLength || longest === 0) return { width, height }
  const scale = maxLength / longest
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export const selectImage = async (
  takePhoto: boolean,
): Promise<TileImage | undefined> => {
  const settings: ImagePickerOptions = {
    mediaTypes: ["images"],
    base64: true,
    exif: false,
  }
  const result =
    takePhoto ?
      await launchCameraAsync(settings)
    : await launchImageLibraryAsync(settings)
  const file = result.assets?.at(0)
  if (!file) return undefined
  const id = nanoid()
  const { resizeImages, imageFormat, imageMaxLength } = usePrefsStore.getState()

  if (!resizeImages) {
    if (!file.base64) throw new Error(i18n.t("errors.couldNotReadFileData"))
    const data = `data:${file.mimeType};base64,` + file.base64
    return {
      content_type: file.mimeType,
      data_url: data,
      height: file.height,
      id,
      path: file.fileName ?? `${id}.jpg`,
      url: data,
      width: file.width,
    }
  }

  const format: {
    saveFormat: SaveFormat
    mimeType: string
    extension: string
  } = imageFormatDetails[imageFormat as ImageFormat]
  const resizer = ImageManipulator.manipulate(file.uri)
  if (file.width && file.height) {
    resizer.resize(getResizeDimensions(file.width, file.height, imageMaxLength))
  } else {
    resizer.resize({ width: imageMaxLength })
  }
  const imageRef = await resizer.renderAsync()
  const imageResult = await imageRef.saveAsync({
    base64: true,
    compress: RESIZE_COMPRESS,
    format: format.saveFormat,
  })
  if (!imageResult.base64)
    throw new Error(i18n.t("errors.couldNotReadFileData"))

  const data = `data:${format.mimeType};base64,` + imageResult.base64
  return {
    content_type: format.mimeType,
    data,
    height: imageResult.height,
    id,
    path: `${id}.${format.extension}`,
    width: imageResult.width,
  }
}

export const loadManifest = async (id: string): Promise<ObfManifest> => {
  const data = await fileAdapter.readTextFromInput(`${id}/manifest.json`)
  const manifest = JSON.parse(data) as ObfManifest
  if (!manifest.root)
    throw new Error(i18n.t("errors.couldNotFindRootInManifest"))
  if (!manifest.paths)
    throw new Error(i18n.t("errors.couldNotFindPathsInManifest"))
  if (!manifest.paths.boards)
    throw new Error(i18n.t("errors.couldNotFindBoardsInManifest"))
  return manifest
}

export const saveManifest = async (id: string, manifest: ObfManifest) => {
  fileAdapter.writeTextToPath(`${id}/manifest.json`, JSON.stringify(manifest))
}

export const saveRootPageId = async (boardId: string, pageId: string) => {
  const manifest = await loadManifest(boardId)
  if (!manifest.paths?.boards)
    throw new Error(i18n.t("errors.couldNotLoadManifestNoBoards"))
  if (!manifest.paths?.boards[pageId])
    throw new Error(i18n.t("errors.couldNotFindPageInManifest"))
  manifest.root = pageId
  await saveManifest(boardId, manifest)
}

export const loadPage = async (
  boardId: string,
  path: string,
  pageId?: string,
): Promise<BoardPage> => {
  if (pageId && `${boardId}/${pageId}` in cachedPages)
    return cachedPages[`${boardId}/${pageId}`]
  const processor = new ObfProcessor({ fileAdapter, sqliteAdapter })
  const tree = await processor.loadIntoTree(`${boardId}/${path}`)
  const id = pageId ?? tree.rootId
  if (!id) throw new Error(i18n.t("errors.noRootPageFound"))
  cachedPages[`${boardId}/${pageId}`] = tree.pages[id]
  return tree.pages[id]
}

export const loadBoard = async (
  input: string | Uint8Array,
  ext = "obf",
): Promise<BoardTree> => {
  const extension = ext.toLowerCase().replace(/^\./, "")
  let tree: AACTree
  if (extension === "spb" || extension === "sps" || extension === "sub.zip") {
    let source = input
    let tempDir: string | undefined
    if (extension === "sub.zip" && typeof input !== "string") {
      tempDir = await fileAdapter.mkTempDir(`snap-${nanoid()}-`)
      source = fileAdapter.join(tempDir, "input.sub.zip")
      await fileAdapter.writeBinaryToPath(source, input)
    }
    try {
      const processor = new SnapProcessor(null, { fileAdapter, sqliteAdapter })
      tree = await processor.loadIntoTree(source)
    } finally {
      if (tempDir) {
        try {
          await fileAdapter.removePath(tempDir, {
            recursive: true,
            force: true,
          })
        } catch {
          // Ignore temp cleanup errors.
        }
      }
    }
  } else {
    const processor = getProcessor(`.${extension}`, {
      fileAdapter,
      sqliteAdapter,
    })
    tree = await processor.loadIntoTree(input)
  }
  const boardTree = tree as unknown as BoardTree
  ensureValidBoardRoot(boardTree)
  preloadTreeImages(tree)
  return boardTree
}

export const saveBoard = async (id: string, tree: BoardTree) => {
  console.log(`Saving board ${id}`)
  const processor = new ObfProcessor({ fileAdapter, sqliteAdapter })
  const newTree = new AACTree()
  const newPages: Record<string, AACPage> = {}
  Object.keys(tree.pages).forEach((k) => {
    newPages[k] = new AACPage(tree.pages[k])
  })
  Object.assign(newTree, tree, { pages: newPages })
  await processor.saveFromTree(newTree, id, true)
}

export const saveBoardPage = async (
  boardId: string,
  pageId: string,
  page: BoardPage,
  path: string,
) => {
  const cacheName = `${boardId}/${pageId}`
  delete cachedPages[cacheName]
  const tree = {
    metadata: {},
    pages: {
      [pageId]: page,
    },
  } as BoardTree
  await saveBoard(`${boardId}/${path}`, tree)
}

export const deleteBoard = async (id: string) => {
  await removePath(id, { recursive: true })
}

export const exportBoard = async (id: string, name: string, ext: string) => {
  const fileName = `${id}.${ext}`
  const tree = await loadBoard(id)
  await saveBoard(fileName, tree)
  await saveFileAs(fileName, `${name}.${ext}`)
}

export const exportLogs = async (entries: HistoryEntry[]) => {
  for (const entry of entries) {
    for (const occurance of entry.occurrences) {
      occurance.timestamp = new Date(occurance.timestamp)
    }
  }
  // Log navigation events as button type with an open_board action,
  // rather than an open_board action
  const exportEntries = entries.map((entry) => ({
    ...entry,
    occurrences: entry.occurrences.map((occurance) =>
      occurance.intent === AACSemanticIntent.NAVIGATE_TO ?
        { ...occurance, intent: AACSemanticIntent.SPEAK_TEXT }
      : occurance,
    ),
  }))
  const oblObject = OblUtil.fromHistoryEntries(exportEntries, "user", appName)
  await saveObjectAs(oblObject, `${appName}_logs.obl`)
}

export const stripObfExt = (path: string) =>
  path.replace(/\.obf$/i, "").replace(/\.obz$/i, "")

export const obfPathsMatch = (path1: string, path2: string) =>
  stripObfExt(path1) === stripObfExt(path2)
