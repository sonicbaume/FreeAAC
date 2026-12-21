// Global mocks for native/platform modules pulled in transitively by the
// pure-utils import graph (utils/file.ts, utils/cache.ts, stores/*).
// Per-test mocks for ./io live in the individual test files.

jest.mock("expo-file-system", () => {
  const joinPath = (...parts: string[]) =>
    parts.filter((part) => part.length > 0).join("/").replace(/\/{2,}/g, "/")
  const dirnamePath = (p: string) => {
    const trimmed = p.replace(/\/+$/, "")
    const idx = trimmed.lastIndexOf("/")
    return idx === -1 ? "." : trimmed.slice(0, idx) || "/"
  }
  const basenamePath = (p: string, suffix?: string) => {
    const name = p.replace(/\/+$/, "").split("/").pop() as string
    return suffix && name.endsWith(suffix)
      ? name.slice(0, name.length - suffix.length)
      : name
  }
  class File {
    uri: string
    size: number
    constructor(...parts: string[]) {
      this.uri = joinPath(...parts)
      this.size = 0
    }
    create = jest.fn()
    write = jest.fn()
    delete = jest.fn()
    bytes = jest.fn(async () => new Uint8Array())
    text = jest.fn(async () => "")
  }
  class Directory {
    uri: string
    name: string
    constructor(...parts: string[]) {
      this.uri = joinPath(...parts)
      this.name = basenamePath(this.uri)
    }
    create = jest.fn()
    delete = jest.fn()
    list = jest.fn(() => [])
  }
  return {
    File,
    Directory,
    Paths: {
      document: "/mock/documents",
      cache: "/mock/cache",
      join: joinPath,
      dirname: dirnamePath,
      basename: basenamePath,
      info: () => ({ exists: false, isDirectory: false }),
    },
  }
})

jest.mock("expo-localization", () => ({
  getLocales: jest.fn(() => [
    { languageTag: "en-US", languageCode: "en" },
  ]),
  useLocales: jest.fn(() => [
    { languageTag: "en-US", languageCode: "en" },
  ]),
}))

jest.mock("expo-image", () => ({
  Image: {
    prefetch: jest.fn(async () => true),
  },
}))

jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn(async () => ({ assets: [], canceled: true })),
}))

jest.mock("expo-image-picker", () => ({
  launchCameraAsync: jest.fn(async () => ({ assets: [], canceled: true })),
  launchImageLibraryAsync: jest.fn(async () => ({
    assets: [],
    canceled: true,
  })),
}))

jest.mock("expo/fetch", () => ({
  fetch: jest.fn(),
}))

jest.mock("react-native-mmkv", () => ({
  createMMKV: jest.fn(() => ({
    get: jest.fn(() => undefined),
    getString: jest.fn(() => undefined),
    set: jest.fn(),
    delete: jest.fn(),
    contains: jest.fn(() => false),
    clearAll: jest.fn(),
  })),
}))
