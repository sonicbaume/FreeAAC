import { AACSemanticIntent } from "@willwade/aac-processors/browser"
import { spawnSync } from "child_process"
import * as fs from "fs"
import * as os from "os"
import * as path from "path"
import { generateNewBoard, generateNewButton, generateNewPage } from "../boards"
import { exportBoard, saveBoard, saveBoardPage } from "../file"
import * as io from "../io"
import { BoardTree } from "../types"

jest.mock("../io", () => {
  const files = new Map<string, Uint8Array>()
  const dirs = new Set<string>()
  const exportedFiles = new Map<string, Uint8Array>()
  const normalize = (p: string) =>
    p.replace(/\/+/g, "/").replace(/^\/+|\/+$/g, "")
  const hasDir = (p: string) => {
    const dir = normalize(p)
    return (
      dirs.has(dir) ||
      [...files.keys()].some((key) => key.startsWith(dir + "/"))
    )
  }
  return {
    getFileFromDocument: jest.fn(),
    getFileSize: jest.fn(
      async (p: string) => files.get(normalize(p))?.length ?? 0,
    ),
    isDirectory: jest.fn(async (p: string) => hasDir(p)),
    listDir: jest.fn(async (p: string) => {
      const prefix = normalize(p) + "/"
      const names = new Set<string>()
      for (const key of files.keys()) {
        if (key.startsWith(prefix))
          names.add(key.slice(prefix.length).split("/")[0])
      }
      for (const dir of dirs) {
        if (dir.startsWith(prefix))
          names.add(dir.slice(prefix.length).split("/")[0])
      }
      return [...names]
    }),
    loadFile: jest.fn(async (p: string) => {
      const data = files.get(normalize(p))
      if (!data) throw new Error(`ENOENT: ${p}`)
      return data
    }),
    mkDir: jest.fn(async (p: string) => {
      dirs.add(normalize(p))
    }),
    mkTempDir: jest.fn(async () => "tmp"),
    pathExists: jest.fn(
      async (p: string) => files.has(normalize(p)) || hasDir(p),
    ),
    removePath: jest.fn(async (p: string) => {
      const target = normalize(p)
      for (const key of [...files.keys()]) {
        if (key === target || key.startsWith(target + "/")) files.delete(key)
      }
      for (const dir of [...dirs]) {
        if (dir === target || dir.startsWith(target + "/")) dirs.delete(dir)
      }
    }),
    saveFile: jest.fn(async (p: string, data: Uint8Array) => {
      files.set(normalize(p), new Uint8Array(data))
      return p
    }),
    saveFileAs: jest.fn(async (uri: string, name: string) => {
      const data = files.get(normalize(uri))
      if (data) exportedFiles.set(name, data)
    }),
    saveObjectAs: jest.fn(async () => undefined),
    __files: files,
    __exportedFiles: exportedFiles,
    __reset: () => {
      files.clear()
      dirs.clear()
      exportedFiles.clear()
    },
  }
})

const mockIo = io as unknown as {
  __files: Map<string, Uint8Array>
  __exportedFiles: Map<string, Uint8Array>
  __reset: () => void
}

const VALIDATOR_DIR = path.resolve(__dirname, "../../tools/obf-validator")
const VALIDATOR_BIN = path.join(VALIDATOR_DIR, "target/release/obf-validator")

const ensureValidator = () => {
  if (fs.existsSync(VALIDATOR_BIN)) return
  const homeCargo = path.join(os.homedir(), ".cargo/bin/cargo")
  const cargo =
    process.env.CARGO ?? (fs.existsSync(homeCargo) ? homeCargo : "cargo")
  const result = spawnSync(
    cargo,
    [
      "build",
      "--release",
      "--quiet",
      "--manifest-path",
      path.join(VALIDATOR_DIR, "Cargo.toml"),
    ],
    { encoding: "utf-8" },
  )
  if (result.status !== 0) {
    throw new Error(
      `Failed to build OBF validator with ${cargo}: ${result.error ?? result.stderr}`,
    )
  }
}

type ValidationIssue = {
  severity: "error" | "warning"
  path: string
  message: string
}

type ValidationReport = {
  path: string
  valid: boolean
  error?: string
  issues: ValidationIssue[]
}

const validateFiles = (entries: [string, Uint8Array][]) => {
  ensureValidator()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "freeaac-obf-"))
  try {
    const paths = entries.map(([name, data]) => {
      const filePath = path.join(dir, name)
      fs.writeFileSync(filePath, data)
      return filePath
    })
    const result = spawnSync(VALIDATOR_BIN, paths, { encoding: "utf-8" })
    if (result.status !== 0) {
      throw new Error(
        `OBF validator failed (${result.status}): ${result.error ?? result.stderr}`,
      )
    }
    return JSON.parse(result.stdout) as ValidationReport[]
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const expectValid = (report: ValidationReport) => {
  const errors = report.issues.filter((issue) => issue.severity === "error")
  expect({ path: report.path, error: report.error, errors }).toEqual({
    path: report.path,
    error: undefined,
    errors: [],
  })
  expect(report.valid).toBe(true)
}

const hideWindow = async <T>(fn: () => Promise<T>): Promise<T> => {
  const g = globalThis as unknown as { window?: unknown }
  const hadWindow = "window" in g
  const savedWindow = g.window
  if (hadWindow) Reflect.deleteProperty(g, "window")
  try {
    return await fn()
  } finally {
    if (hadWindow) g.window = savedWindow
  }
}

const makeTree = (): BoardTree => {
  const { tree } = generateNewBoard(2, 2)
  const homeId = Object.keys(tree.pages)[0]
  const home = tree.pages[homeId]

  const second = generateNewPage(2, 2, null, 1, "Second page")
  const secondId = second.id

  const image = {
    id: "img-hello",
    content_type: "image/png",
    data: "data:image/png;base64,QUJD",
    width: 64,
    height: 64,
    path: "img-hello.png",
  }

  const speak = {
    ...generateNewButton(homeId),
    id: "btn-hello",
    label: "hello",
    message: "hello there",
    semanticAction: {
      intent: AACSemanticIntent.SPEAK_TEXT,
      text: "hello there",
    },
    image: image.data,
    parameters: { image_id: image.id },
  }
  const navigate = {
    ...generateNewButton(homeId),
    id: "btn-more",
    label: "more",
    message: "more",
    targetPageId: secondId,
    semanticAction: {
      intent: AACSemanticIntent.NAVIGATE_TO,
      targetId: secondId,
      text: "more",
    },
  }

  home.buttons = [speak, navigate]
  home.images = [image]
  home.grid[0][0] = speak
  home.grid[0][1] = navigate

  const cameraImage = {
    id: "img-home",
    content_type: "image/jpeg",
    data_url: "data:image/jpeg;base64,QUJD",
    height: 128,
    path: "photo.jpg",
    url: "data:image/jpeg;base64,QUJD",
    width: 256,
  }
  const back = {
    ...generateNewButton(secondId),
    id: "btn-back",
    label: "home",
    message: "home",
    targetPageId: homeId,
    semanticAction: {
      intent: AACSemanticIntent.NAVIGATE_TO,
      targetId: homeId,
      text: "home",
    },
    parameters: { image_id: cameraImage.id },
  }
  second.buttons = [back]
  second.images = [cameraImage]
  second.grid[0][0] = back

  tree.pages[secondId] = second
  tree.metadata.defaultHomePageId = homeId
  return tree
}

const findFiles = (suffix: string) =>
  [...mockIo.__files.entries()].filter(([name]) => name.endsWith(suffix))

describe("OBF standards compliance", () => {
  beforeEach(() => {
    mockIo.__reset()
  })

  it("saveBoard writes valid .obf files for a new empty board", async () => {
    const { tree } = generateNewBoard(3, 4)
    await hideWindow(() => saveBoard("board-empty", tree))

    const pageFiles = findFiles(".obf")
    expect(pageFiles.length).toBe(1)

    const reports = validateFiles(
      pageFiles.map(([name, data]) => [path.basename(name), data]),
    )
    reports.forEach(expectValid)
  })

  it("saveBoard writes valid .obf page files", async () => {
    const tree = makeTree()
    await hideWindow(() => saveBoard("board-1", tree))

    const pageFiles = findFiles(".obf")
    expect(pageFiles.length).toBe(2)

    const reports = validateFiles(
      pageFiles.map(([name, data]) => [path.basename(name), data]),
    )
    reports.forEach(expectValid)
  })

  it("saveBoardPage writes a valid .obf page file", async () => {
    const tree = makeTree()
    const [homeId, home] = Object.entries(tree.pages)[0]
    await hideWindow(() =>
      saveBoardPage("board-1", homeId, home, `${homeId}.obf`),
    )

    const pageFiles = findFiles(".obf")
    expect(pageFiles.length).toBe(1)

    const reports = validateFiles(
      pageFiles.map(([name, data]) => [path.basename(name), data]),
    )
    reports.forEach(expectValid)
  })

  it("reports non-compliant .obf files as invalid", () => {
    const badBoard = new TextEncoder().encode(
      JSON.stringify({
        format: "wrong-format",
        id: "bad",
        locale: "",
        name: "",
        buttons: [],
        grid: { rows: 0, columns: 0, order: [] },
        images: [],
        sounds: [],
      }),
    )
    const reports = validateFiles([["bad.obf", badBoard]])
    expect(reports[0].valid).toBe(false)
    expect(reports[0].issues.some((issue) => issue.severity === "error")).toBe(
      true,
    )
  })

  it("exportBoard writes a valid .obz archive", async () => {
    const tree = makeTree()
    await hideWindow(async () => {
      await saveBoard("board-1", tree)
      await exportBoard("board-1", "My Board", "obz")
    })

    const exported = mockIo.__exportedFiles.get("My Board.obz")
    expect(exported).toBeDefined()

    const reports = validateFiles([["My Board.obz", exported as Uint8Array]])
    reports.forEach(expectValid)
  })
})
