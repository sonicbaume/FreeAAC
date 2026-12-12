
import {
  getFileExt,
  getFileType,
  obfPathsMatch,
  stripObfExt,
} from "../file"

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
    expect(() => getFileType("xyz")).toThrow(
      "Unknown file extension: xyz",
    )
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
