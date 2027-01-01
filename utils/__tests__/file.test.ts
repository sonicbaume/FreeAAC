import { AACSemanticIntent } from "@willwade/aac-processors/browser"
import * as ImagePicker from "expo-image-picker"
import * as ExpoManipulator from "expo-image-manipulator"
import {
  exportLogs,
  getFileExt,
  getFileType,
  getResizeDimensions,
  obfPathsMatch,
  selectImage,
  stripObfExt,
} from "../file"
import { saveObjectAs } from "../io"
import { LogEvent, parseLogContent, parseLogEvent } from "../logging"
import { appName } from "../consts"
import { usePrefsStore } from "../../stores/prefs"
import { BoardButton } from "../types"

jest.mock("expo-image-manipulator", () => {
  const saveAsync = jest.fn(async () => ({
    base64: "QUJD",
    width: 512,
    height: 256,
  }))
  const manipulator: { resize: jest.Mock; renderAsync: jest.Mock } = {
    resize: jest.fn(() => manipulator),
    renderAsync: jest.fn(async () => ({ saveAsync })),
  }
  return {
    SaveFormat: { JPEG: "jpeg", PNG: "png", WEBP: "webp" },
    ImageManipulator: { manipulate: jest.fn(() => manipulator) },
    __manipulator: manipulator,
    __saveAsync: saveAsync,
  }
})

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

describe("getFileExt", () => {
  it("returns the lower-cased extension", () => {
    expect(getFileExt("Board.OBF")).toBe("obf")
    expect(getFileExt("archive.tar.gz")).toBe("gz")
    expect(getFileExt("my.board.obz")).toBe("obz")
  })

  it("returns the whole name when there is no dot", () => {
    expect(getFileExt("noext")).toBe("noext")
  })

  it("returns an empty string for a trailing dot", () => {
    expect(getFileExt("file.")).toBe("")
  })
})

describe("getFileType", () => {
  const cases: [string, string, string][] = [
    ["json", "application/json", "public.json"],
    ["obf", "application/json", "public.json"],
    ["obl", "application/json", "public.json"],
    ["grd", "application/json", "public.json"],
    ["obz", "application/zip", "public.zip-archive"],
    ["gridset", "application/zip", "public.zip-archive"],
    ["spb", "application/zip", "public.zip-archive"],
    ["sps", "application/zip", "public.zip-archive"],
    ["dot", "text/vnd.graphviz", "public.data"],
    ["opml", "application/xml", "public.xml"],
    ["ce", "application/octet-stream", "public.data"],
    ["plist", "application/x-plist", "com.apple.property-list"],
  ]

  it.each(cases)("maps .%s to %s / %s", (ext, mimeType, UTI) => {
    expect(getFileType(ext)).toEqual({ mimeType, UTI })
  })

  it("throws on an unknown extension", () => {
    expect(() => getFileType("xyz")).toThrow("Unknown file extension: xyz")
  })
})

describe("stripObfExt", () => {
  it("strips a trailing .obf/.obz case-insensitively", () => {
    expect(stripObfExt("a/b/page.obf")).toBe("a/b/page")
    expect(stripObfExt("page.OBZ")).toBe("page")
    expect(stripObfExt("page.ObF")).toBe("page")
  })

  it("only strips the trailing extension", () => {
    expect(stripObfExt("page.obf.obf")).toBe("page.obf")
    expect(stripObfExt("page.obf.zip")).toBe("page.obf.zip")
  })

  it("leaves paths without the extension unchanged", () => {
    expect(stripObfExt("a/b/page")).toBe("a/b/page")
    expect(stripObfExt("my.obf-board")).toBe("my.obf-board")
  })
})

describe("obfPathsMatch", () => {
  it("matches paths differing only by .obf/.obz suffix", () => {
    expect(obfPathsMatch("a.obf", "a")).toBe(true)
    expect(obfPathsMatch("a.obz", "a.obf")).toBe(true)
    expect(obfPathsMatch("dir/a.OBF", "dir/a")).toBe(true)
  })

  it("does not match different paths", () => {
    expect(obfPathsMatch("a/b.obf", "a/c.obf")).toBe(false)
    expect(obfPathsMatch("a", "ab")).toBe(false)
  })
})

describe("exportLogs", () => {
  it("exports navigate presses as button events with the target as :open_board destination", async () => {
    const saveMock = saveObjectAs as jest.Mock
    saveMock.mockClear()
    const button = {
      id: "btn-nav",
      label: "drinks",
      semanticAction: {
        intent: AACSemanticIntent.NAVIGATE_TO,
        targetId: "drinks-page",
      },
    } as unknown as BoardButton
    const event: LogEvent = { type: "navigate", button, spoken: false }
    const entry = {
      id: "1",
      source: "OBL",
      content: parseLogContent(event),
      occurrences: [parseLogEvent(event, "page1", "board1")],
    }
    await exportLogs([entry])
    expect(saveMock).toHaveBeenCalledTimes(1)
    const [obl, name] = saveMock.mock.calls[0]
    expect(name).toMatch(/\.obl$/)
    expect(obl.format).toBe("open-board-log-0.1")
    expect(obl.sessions[0].events).toHaveLength(1)
    expect(obl.sessions[0].events[0]).toMatchObject({
      type: "button",
      label: "drinks",
      spoken: false,
      button_id: "btn-nav",
      board_id: "board1",
      actions: [{ action: ":open_board", destination_board_id: "drinks-page" }],
    })
  })

  it("exports sorted multi-event logs with session bounds from first to last event", async () => {
    const saveMock = saveObjectAs as jest.Mock
    saveMock.mockClear()
    const makeEntry = (event: LogEvent, timestamp: string) => {
      const occurrence = parseLogEvent(event, "page1", "board1")
      occurrence.timestamp = new Date(timestamp)
      return {
        id: "entry-" + timestamp,
        source: "OBL",
        content: parseLogContent(event),
        occurrences: [occurrence],
      }
    }
    const button = {
      id: "btn1",
      label: "happy",
      semanticAction: { text: "I am happy" },
    } as unknown as BoardButton
    await exportLogs([
      makeEntry(
        { type: "button", button, spoken: true },
        "2023-01-01T10:02:00Z",
      ),
      makeEntry({ type: "home" }, "2023-01-01T10:01:00Z"),
    ])
    expect(saveMock).toHaveBeenCalledTimes(1)
    const [obl, name] = saveMock.mock.calls[0]
    expect(name).toBe(appName + "_logs.obl")
    expect(obl.user_id).toBe("user")
    expect(obl.source).toBe(appName)
    expect(obl.sessions[0]).toMatchObject({
      type: "log",
      started: "2023-01-01T10:01:00.000Z",
      ended: "2023-01-01T10:02:00.000Z",
    })
    const events = obl.sessions[0].events
    expect(events).toHaveLength(2)
    expect(events[0]).toMatchObject({ type: "action", action: ":home" })
    expect(events[1]).toMatchObject({
      type: "button",
      label: "happy",
      spoken: true,
      button_id: "btn1",
      board_id: "board1",
      vocalization: "I am happy",
    })
  })
})

describe("getResizeDimensions", () => {
  it("caps the longest side preserving aspect ratio", () => {
    expect(getResizeDimensions(2048, 1024, 512)).toEqual({
      width: 512,
      height: 256,
    })
    expect(getResizeDimensions(1024, 2048, 512)).toEqual({
      width: 256,
      height: 512,
    })
  })

  it("leaves images within the limit untouched", () => {
    expect(getResizeDimensions(300, 200, 512)).toEqual({
      width: 300,
      height: 200,
    })
    expect(getResizeDimensions(512, 512, 512)).toEqual({
      width: 512,
      height: 512,
    })
  })

  it("rounds scaled dimensions", () => {
    expect(getResizeDimensions(1000, 333, 512)).toEqual({
      width: 512,
      height: 170,
    })
  })
})

describe("selectImage", () => {
  const mocks = ExpoManipulator as unknown as {
    __manipulator: { resize: jest.Mock; renderAsync: jest.Mock }
    __saveAsync: jest.Mock
  }
  const launchMock = ImagePicker.launchImageLibraryAsync as jest.Mock

  const mockPickedImage = (overrides: object = {}) => {
    launchMock.mockResolvedValue({
      canceled: false,
      assets: [
        {
          uri: "file:///photo.jpg",
          base64: "QUJD",
          mimeType: "image/jpeg",
          width: 2048,
          height: 1024,
          fileName: "photo.jpg",
          ...overrides,
        },
      ],
    })
  }

  beforeEach(() => {
    usePrefsStore.setState({
      resizeImages: true,
      imageFormat: "webp",
      imageMaxLength: 512,
    })
    mocks.__manipulator.resize.mockClear()
    mocks.__saveAsync.mockClear()
    launchMock.mockReset()
  })

  it("resizes to the max length and saves as webp by default", async () => {
    mockPickedImage()
    const image = await selectImage(false)
    expect(mocks.__manipulator.resize).toHaveBeenCalledWith({
      width: 512,
      height: 256,
    })
    expect(mocks.__saveAsync).toHaveBeenCalledWith(
      expect.objectContaining({ format: "webp" }),
    )
    expect(image).toMatchObject({
      content_type: "image/webp",
      data: "data:image/webp;base64,QUJD",
      width: 512,
      height: 256,
    })
    expect(image?.path).toMatch(/\.webp$/)
  })

  it("uses the configured format and max length", async () => {
    usePrefsStore.setState({ imageFormat: "png", imageMaxLength: 256 })
    mockPickedImage()
    const image = await selectImage(false)
    expect(mocks.__manipulator.resize).toHaveBeenCalledWith({
      width: 256,
      height: 128,
    })
    expect(mocks.__saveAsync).toHaveBeenCalledWith(
      expect.objectContaining({ format: "png" }),
    )
    expect(image?.content_type).toBe("image/png")
    expect(image?.path).toMatch(/\.png$/)
  })

  it("keeps uploaded SVGs as vector data without rasterizing", async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 32"><rect width="64" height="32"/></svg>'
    const base64 = Buffer.from(svg).toString("base64")
    mockPickedImage({
      uri: "blob:http://localhost/icon",
      base64,
      mimeType: "image/svg+xml",
      width: 0,
      height: 0,
      fileName: "icon.svg",
    })

    const image = await selectImage(false)

    expect(mocks.__manipulator.resize).not.toHaveBeenCalled()
    expect(mocks.__saveAsync).not.toHaveBeenCalled()
    expect(image).toMatchObject({
      content_type: "image/svg+xml",
      data: `data:image/svg+xml;base64,${base64}`,
      path: "icon.svg",
    })
  })

  it("keeps the original image untouched when resizing is off", async () => {
    usePrefsStore.setState({ resizeImages: false })
    mockPickedImage()
    const image = await selectImage(false)
    expect(mocks.__manipulator.resize).not.toHaveBeenCalled()
    expect(image).toMatchObject({
      content_type: "image/jpeg",
      data_url: "data:image/jpeg;base64,QUJD",
      height: 1024,
      path: "photo.jpg",
      url: "data:image/jpeg;base64,QUJD",
      width: 2048,
    })
  })
})
