import { AACSemanticIntent } from "@willwade/aac-processors/browser"
import { appName } from "../consts"
import { exportLogs } from "../file"
import * as io from "../io"
import { LogEvent, parseLogContent, parseLogEvent } from "../logging"
import { BoardButton } from "../types"
import { expectValid, validateFiles } from "../../test/validator"

jest.mock("../io", () => {
  const exported = new Map<string, unknown>()
  return {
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
    saveObjectAs: jest.fn(async (data: unknown, name: string) => {
      exported.set(name, data)
    }),
    __exported: exported,
    __reset: () => exported.clear(),
  }
})

const mockIo = io as unknown as {
  __exported: Map<string, unknown>
  __reset: () => void
}

const makeButton = (overrides: object = {}) =>
  ({
    id: "btn1",
    label: "happy",
    semanticAction: { text: "I am happy" },
    image: "https://example.com/happy.png",
    ...overrides,
  }) as unknown as BoardButton

const entryFor = (event: LogEvent, timestamp: string) => {
  const occurrence = parseLogEvent(event, "page1", "board1")
  occurrence.timestamp = new Date(timestamp)
  return {
    id: "entry-" + timestamp,
    source: "OBL",
    content: parseLogContent(event),
    occurrences: [occurrence],
  }
}

describe("OBL standards compliance", () => {
  beforeEach(() => {
    mockIo.__reset()
  })

  it("exports a standards-compliant .obl containing all event types", async () => {
    const button = makeButton()
    const navigateButton = makeButton({
      id: "btn-nav",
      label: "drinks",
      semanticAction: {
        intent: AACSemanticIntent.NAVIGATE_TO,
        targetId: "drinks-page",
      },
    })
    await exportLogs([
      entryFor({ type: "copy" }, "2023-01-01T10:10:00Z"),
      entryFor(
        { type: "sentence", content: "I want a drink" },
        "2023-01-01T10:08:00Z",
      ),
      entryFor(
        { type: "navigate", button: navigateButton, spoken: false },
        "2023-01-01T10:04:00Z",
      ),
      entryFor(
        { type: "button", button, spoken: true, goHomeOnPress: "homePage" },
        "2023-01-01T10:02:00Z",
      ),
      entryFor({ type: "home" }, "2023-01-01T10:03:00Z"),
      entryFor({ type: "back" }, "2023-01-01T10:05:00Z"),
      entryFor({ type: "backspace" }, "2023-01-01T10:06:00Z"),
      entryFor({ type: "clear" }, "2023-01-01T10:07:00Z"),
      entryFor({ type: "home" }, "2023-01-01T10:09:00Z"),
    ])

    const exported = mockIo.__exported.get(`${appName}_logs.obl`)
    expect(exported).toBeDefined()
    const bytes = new TextEncoder().encode(JSON.stringify(exported))
    const reports = validateFiles([[`${appName}_logs.obl`, bytes]])
    reports.forEach(expectValid)
  })

  it("exports a standards-compliant .obl for an empty log", async () => {
    await exportLogs([])

    const exported = mockIo.__exported.get(`${appName}_logs.obl`)
    expect(exported).toBeDefined()
    const bytes = new TextEncoder().encode(JSON.stringify(exported))
    const reports = validateFiles([[`${appName}_logs.obl`, bytes]])
    reports.forEach(expectValid)
  })

  it("reports non-compliant .obl files as invalid", () => {
    const badLog = new TextEncoder().encode(
      JSON.stringify({
        format: "wrong-format",
        user_id: "user",
        sessions: [],
      }),
    )
    const reports = validateFiles([["bad.obl", badLog]])
    expect(reports[0].valid).toBe(false)
    expect(reports[0].issues.some((issue) => issue.severity === "error")).toBe(
      true,
    )
  })
})
