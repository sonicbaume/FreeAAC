// Smoke test: parse the smallest real templates downloaded from
// data.free-aac.org (catalogued in utils/consts.ts). Only the smallest
// .obf and smallest .obz are downloaded for now; expand gradually to the
// remaining templates below (ascending size), then to full OBF round-trip
// tests (deferred).
//
// Expansion backlog (name, ext, catalogued size in bytes):
// - CommuniKate 12, obz, 13034790
// - CommuniKate 20, obz, 13473789
// - Quick Core 60, obz, 34898633
// - Quick Core 40, obz, 35437986
// - Sequoia 15, obz, 37270902
// - Vocal Flair 40, obz, 45693565
// - Vocal Flair 24, obz, 47790492
// - Vocal Flair 60, obz, 49749643
// - Vocal Flair 112, obz, 56793687
// - Vocal Flair 84 with Keyboard, obz, 56888236
// - Vocal Flair 84, obz, 57289383
// - Quick Core 84, obz, 70257878
// - Quick Core 112, obz, 70393954


import * as fs from "fs/promises"
import * as https from "https"
import * as os from "os"
import * as path from "path"
import { getHomePageId } from "../boards"
import { BoardTemplate, templates } from "../consts"
import { getFileExt, loadBoard } from "../file"

jest.mock("../io", () => ({
  getFileFromDocument: jest.fn(),
  getFileSize: jest.fn(async () => 0),
  isDirectory: jest.fn(async () => false),
  listDir: jest.fn(async () => []),
  loadFile: jest.fn(async () => new Uint8Array()),
  mkDir: jest.fn(async () => undefined),
  mkTempDir: jest.fn(async () => "tmp"),
  pathExists: jest.fn(async () => false),
  removePath: jest.fn(async () => undefined),
  saveFile: jest.fn(async (path: string) => path),
  saveFileAs: jest.fn(async () => undefined),
  saveObjectAs: jest.fn(async () => undefined),
}))

const CACHE_ROOT = path.join(os.tmpdir(), "freeaac-template-cache")
const TEST_TIMEOUT_MS = 180000

const downloadOnce = async (url: string) => {
  const chunks: Buffer[] = []
  await new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        res.on("data", (chunk) => {
          chunks.push(chunk as Buffer)
        })
        res.on("end", () => resolve(undefined))
        res.on("error", reject)
      })
      .on("error", reject)
  })
  return Buffer.concat(chunks)
}

const downloadWithRetry = async (url: string) => {
  let lastError: unknown = undefined
  for (let attempt = 0; attempt !== 2; attempt++) {
    try {
      return await downloadOnce(url)
    } catch (e) {
      lastError = e
    }
  }
  throw lastError
}

const ensureDownloaded = async (template: BoardTemplate) => {
  const filename = template.url.split("/").pop() as string
  const dirName = filename + "." + template.size
  const dir = path.join(CACHE_ROOT, dirName)
  const filePath = path.join(dir, filename)
  try {
    const stat = await fs.stat(filePath)
    if (stat.size === template.size) {
      return await fs.readFile(filePath)
    }
  } catch {
    // not cached yet: fall through to download
  }
  const bytes = await downloadWithRetry(template.url)
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(filePath, bytes)
  return bytes
}

const smallestOfExt = (ext: string) =>
  templates
    .filter((template) => getFileExt(template.url) === ext)
    .sort((a, b) => a.size - b.size)[0]

const smokeTemplates = [smallestOfExt("obf"), smallestOfExt("obz")]

// The processors' zip adapter picks its Node or browser backend by checking
// for a window global, which jest-expo defines. Hide it while parsing so
// the adapter uses require("adm-zip") instead of a dynamic import, which
// Jest's VM does not support without --experimental-vm-modules.
const loadTemplate = async (bytes: Buffer, ext: string) => {
  const g = globalThis as unknown as { window?: unknown }
  const hadWindow = "window" in g
  const savedWindow = g.window
  if (hadWindow) {
    Reflect.deleteProperty(g, "window")
  }
  try {
    return await loadBoard(bytes, ext)
  } finally {
    if (hadWindow) {
      g.window = savedWindow
    }
  }
}

describe("downloaded template smoke test", () => {
  it("selects the smallest .obf and smallest .obz from the catalogue", () => {
    expect(smokeTemplates.map((t) => getFileExt(t.url))).toEqual([
      "obf",
      "obz",
    ])
    for (const chosen of smokeTemplates) {
      const ext = getFileExt(chosen.url)
      const minSize = Math.min(
        ...templates
          .filter((t) => getFileExt(t.url) === ext)
          .map((t) => t.size),
      )
      expect(chosen.size).toBe(minSize)
    }
  })

  it.each(smokeTemplates.map((t) => [t]))(
    "downloads and parses %s",
    async (template) => {
      const bytes = await ensureDownloaded(template)
      expect(bytes.length).toBeGreaterThan(0)

      const tree = await loadTemplate(bytes, getFileExt(template.url))
      const pages = Object.values(tree.pages)
      expect(pages.length).toBeGreaterThan(0)

      const homePageId = getHomePageId(tree)
      expect(tree.pages[homePageId]).toBeDefined()
      expect(tree.pages[homePageId].grid.length).toBeGreaterThan(0)

      for (const [pageId, page] of Object.entries(tree.pages)) {
        expect(pageId).not.toBe("")
        expect(page.id).not.toBe("")
        expect(Array.isArray(page.grid)).toBe(true)
        for (const button of page.buttons) {
          expect(button.id).not.toBe("")
        }
      }
    },
    TEST_TIMEOUT_MS,
  )
})
