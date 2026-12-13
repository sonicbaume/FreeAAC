import {
  AACSemanticCategory,
  AACSemanticIntent,
} from "@willwade/aac-processors/browser"
import { OblUtil } from "@willwade/aac-processors/metrics"
import { BoardButton } from "../types"
import { LogEvent, parseLogContent, parseLogEvent } from "../logging"

const makeButton = (overrides: object = {}) =>
  ({
    id: "btn1",
    label: "happy",
    semanticAction: { text: "I am happy" },
    image: "https://example.com/happy.png",
    ...overrides,
  }) as unknown as BoardButton

describe("parseLogEvent intent/category/type mapping", () => {
  const cases: [LogEvent, string, string, string][] = [
    [
      { type: "button", button: makeButton(), spoken: true },
      AACSemanticIntent.SPEAK_TEXT,
      AACSemanticCategory.COMMUNICATION,
      "button",
    ],
    [
      { type: "navigate", button: makeButton(), spoken: false },
      AACSemanticIntent.NAVIGATE_TO,
      AACSemanticCategory.NAVIGATION,
      "button",
    ],
    [
      { type: "sentence", content: "hello" },
      AACSemanticIntent.SPEAK_TEXT,
      AACSemanticCategory.COMMUNICATION,
      "utterance",
    ],
    [
      { type: "home" },
      AACSemanticIntent.GO_HOME,
      AACSemanticCategory.NAVIGATION,
      "action",
    ],
    [
      { type: "back" },
      AACSemanticIntent.GO_BACK,
      AACSemanticCategory.NAVIGATION,
      "action",
    ],
    [
      { type: "backspace" },
      AACSemanticIntent.DELETE_WORD,
      AACSemanticCategory.TEXT_EDITING,
      "action",
    ],
    [
      { type: "clear" },
      AACSemanticIntent.CLEAR_TEXT,
      AACSemanticCategory.TEXT_EDITING,
      "action",
    ],
    [
      { type: "copy" },
      AACSemanticIntent.COPY_TEXT,
      AACSemanticCategory.TEXT_EDITING,
      "action",
    ],
  ]

  it.each(cases)(
    "maps %s events",
    (event, intent, category, type) => {
      const occurrence = parseLogEvent(event, "page1", "board1")
      expect(occurrence.intent).toBe(intent)
      expect(occurrence.category).toBe(category)
      expect(occurrence.type).toBe(type)
      expect(occurrence.pageId).toBe("page1")
      expect(occurrence.boardId).toBe("board1")
      expect(occurrence.timestamp).toBeInstanceOf(Date)
      if (event.type === "button" || event.type === "navigate") {
        expect(occurrence.spoken).toBe(event.spoken)
      }
    },
  )
})

describe("parseLogEvent button events", () => {
  it("records vocalization, button id and http image url", () => {
    const occurrence = parseLogEvent({
      type: "button",
      button: makeButton(),
      spoken: true,
    })
    expect(occurrence.spoken).toBe(true)
    expect(occurrence.vocalization).toBe("I am happy")
    expect(occurrence.buttonId).toBe("btn1")
    expect(occurrence.imageUrl).toBe("https://example.com/happy.png")
    expect(occurrence.actions).toBeUndefined()
  })

  it("omits non-http image urls and missing vocalization", () => {
    const occurrence = parseLogEvent({
      type: "button",
      button: makeButton({
        semanticAction: {},
        image: "data:image/png;base64,abc",
      }),
      spoken: true,
    })
    expect(occurrence.spoken).toBe(true)
    expect(occurrence.vocalization).toBeUndefined()
    expect(occurrence.imageUrl).toBeUndefined()
  })

  it("adds an :auto_home action only when goHomeOnPress is set", () => {
    const withHome = parseLogEvent({
      type: "button",
      button: makeButton(),
      spoken: true,
      goHomeOnPress: "homePage",
    })
    expect(withHome.actions).toEqual([
      { action: ":auto_home", destination_board_id: "homePage" },
    ])
    const withoutHome = parseLogEvent({
      type: "button",
      button: makeButton(),
      spoken: true,
    })
    expect(withoutHome.actions).toBeUndefined()
  })

  it.each([true, false])(
    "records spoken=%s on the occurrence and in the exported .obl event",
    (spoken) => {
      const event: LogEvent = {
        type: "button",
        button: makeButton(),
        spoken,
      }
      const occurrence = parseLogEvent(event, "page1", "board1")
      expect(occurrence.spoken).toBe(spoken)

      const entry = {
        id: "1",
        source: "OBL",
        content: parseLogContent(event),
        occurrences: [occurrence],
      }
      const obl = OblUtil.fromHistoryEntries([entry], "user", "FreeAAC")
      expect(obl.sessions[0].events).toHaveLength(1)
      expect(obl.sessions[0].events[0]).toMatchObject({
        type: "button",
        spoken,
      })
    },
  )

  it("records the navigate target and an :open_board action", () => {
    const occurrence = parseLogEvent(
      {
        type: "navigate",
        button: makeButton({
          semanticAction: {
            intent: AACSemanticIntent.NAVIGATE_TO,
            targetId: "drinks-page",
          },
        }),
        spoken: false,
      },
      "page1",
      "board1",
    )
    expect(occurrence.type).toBe("button")
    expect(occurrence.intent).toBe(AACSemanticIntent.NAVIGATE_TO)
    expect(occurrence.targetPageId).toBe("drinks-page")
    expect(occurrence.actions).toEqual([
      { action: ":open_board", destination_board_id: "drinks-page" },
    ])
  })

  it("falls back to button.targetPageId for the navigate target", () => {
    const occurrence = parseLogEvent({
      type: "navigate",
      button: makeButton({
        semanticAction: {},
        targetPageId: "drinks-page",
      }),
      spoken: true,
    })
    expect(occurrence.targetPageId).toBe("drinks-page")
    expect(occurrence.actions).toEqual([
      { action: ":open_board", destination_board_id: "drinks-page" },
    ])
  })

  it("appends :auto_home after :open_board when goHomeOnPress is set", () => {
    const occurrence = parseLogEvent({
      type: "navigate",
      button: makeButton({
        semanticAction: { targetId: "drinks-page" },
      }),
      spoken: false,
      goHomeOnPress: "homePage",
    })
    expect(occurrence.actions).toEqual([
      { action: ":open_board", destination_board_id: "drinks-page" },
      { action: ":auto_home", destination_board_id: "homePage" },
    ])
  })

  it("does not record a target for plain button events", () => {
    const occurrence = parseLogEvent({
      type: "button",
      button: makeButton({
        semanticAction: { targetId: "drinks-page" },
      }),
      spoken: true,
    })
    expect(occurrence.targetPageId).toBeUndefined()
    expect(occurrence.actions).toBeUndefined()
  })
})

describe("action token export", () => {
  const exportSingle = (event: LogEvent, content: string) => {
    const occurrence = parseLogEvent(event)
    const obl = OblUtil.fromHistoryEntries(
      [{ id: "1", source: "OBL", content, occurrences: [occurrence] }],
      "user",
      "FreeAAC",
    )
    return obl.sessions[0].events[0]
  }

  it("maps DELETE_WORD to :backspace via the intent mapping, not content fallback", () => {
    // Content deliberately differs from the token: without the upstream
    // DELETE_WORD mapping the exporter would fall back to entry content.
    const exported = exportSingle({ type: "backspace" }, "delete-word-entry")
    expect(exported).toMatchObject({ type: "action", action: ":backspace" })
  })

  it("keeps :copy as a custom out-of-spec action token", () => {
    const event: LogEvent = { type: "copy" }
    const exported = exportSingle(event, parseLogContent(event))
    expect(exported).toMatchObject({ type: "action", action: ":copy" })
  })
})

// Export-level tests: shape of the .obl document produced by
// OblUtil.fromHistoryEntries, per specs/open-board-logging-format.md.
// The optional /* NOTICE */ header is not asserted here: exportLogs does
// not emit it yet (tracked separately, #145).
describe("exported OBL file shape", () => {
  const entryFor = (
    event: LogEvent,
    timestamp: string,
    pageId = "page1",
    boardId = "board1",
  ) => {
    const occurrence = parseLogEvent(event, pageId, boardId)
    occurrence.timestamp = new Date(timestamp)
    return {
      id: "entry-" + timestamp,
      source: "OBL",
      content: parseLogContent(event),
      occurrences: [occurrence],
    }
  }

  it("writes format, user, source and a single session spanning the events", () => {
    const obl = OblUtil.fromHistoryEntries(
      [
        entryFor(
          { type: "button", button: makeButton(), spoken: true },
          "2023-01-01T10:02:00Z",
        ),
        entryFor(
          { type: "sentence", content: "hello" },
          "2023-01-01T10:01:00Z",
        ),
      ],
      "user-123",
      "FreeAAC",
    )
    expect(obl.format).toBe("open-board-log-0.1")
    expect(obl.user_id).toBe("user-123")
    expect(obl.source).toBe("FreeAAC")
    expect(obl.sessions).toHaveLength(1)
    expect(obl.sessions[0]).toMatchObject({
      id: "session-1",
      type: "log",
      started: "2023-01-01T10:01:00.000Z",
      ended: "2023-01-01T10:02:00.000Z",
    })
  })

  it("sorts events by timestamp and gives each a unique string id", () => {
    const obl = OblUtil.fromHistoryEntries(
      [
        entryFor({ type: "home" }, "2023-01-01T10:03:00Z"),
        entryFor(
          { type: "sentence", content: "hello" },
          "2023-01-01T10:01:00Z",
        ),
        entryFor({ type: "clear" }, "2023-01-01T10:02:00Z"),
      ],
      "user-123",
      "FreeAAC",
    )
    const events = obl.sessions[0].events
    expect(events.map((e) => e.timestamp)).toEqual([
      "2023-01-01T10:01:00.000Z",
      "2023-01-01T10:02:00.000Z",
      "2023-01-01T10:03:00.000Z",
    ])
    const ids = events.map((e) => e.id)
    for (const id of ids) {
      expect(typeof id).toBe("string")
      expect(id).not.toBe("")
    }
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("exports button events with snake_case fields and recorded actions", () => {
    const obl = OblUtil.fromHistoryEntries(
      [
        entryFor(
          {
            type: "button",
            button: makeButton(),
            spoken: true,
            goHomeOnPress: "homePage",
          },
          "2023-01-01T10:01:00Z",
        ),
      ],
      "user-123",
      "FreeAAC",
    )
    const event = obl.sessions[0].events[0]
    expect(event).toMatchObject({
      type: "button",
      label: "happy",
      spoken: true,
      button_id: "btn1",
      board_id: "board1",
      vocalization: "I am happy",
      image_url: "https://example.com/happy.png",
      actions: [{ action: ":auto_home", destination_board_id: "homePage" }],
    })
    expect(event).not.toHaveProperty("buttonId")
    expect(event).not.toHaveProperty("imageUrl")
  })

  it("omits image_url for non-http button images", () => {
    const obl = OblUtil.fromHistoryEntries(
      [
        entryFor(
          {
            type: "button",
            button: makeButton({ image: "data:image/png;base64,abc" }),
            spoken: true,
          },
          "2023-01-01T10:01:00Z",
        ),
      ],
      "user-123",
      "FreeAAC",
    )
    // The exporter sets image_url: undefined, which JSON drops.
    expect(JSON.stringify(obl.sessions[0].events[0])).not.toContain(
      "image_url",
    )
  })

  it("exports sentence events as utterances with text", () => {
    const obl = OblUtil.fromHistoryEntries(
      [
        entryFor(
          { type: "sentence", content: "I want a drink" },
          "2023-01-01T10:01:00Z",
        ),
      ],
      "user-123",
      "FreeAAC",
    )
    const event = obl.sessions[0].events[0]
    expect(event).toMatchObject({
      type: "utterance",
      text: "I want a drink",
    })
    expect(event).not.toHaveProperty("action")
    expect(event).not.toHaveProperty("label")
  })

  it.each([
    ["home", ":home"],
    ["back", ":back"],
    ["clear", ":clear"],
  ] as [LogEvent["type"], string][])(
    "exports %s events as :tokens action events",
    (type, token) => {
      const event: LogEvent = { type } as LogEvent
      const obl = OblUtil.fromHistoryEntries(
        [entryFor(event, "2023-01-01T10:01:00Z")],
        "user-123",
        "FreeAAC",
      )
      expect(obl.sessions[0].events[0]).toMatchObject({
        type: "action",
        action: token,
      })
    },
  )

  it("exports an empty session for no entries", () => {
    const obl = OblUtil.fromHistoryEntries([], "user-123", "FreeAAC")
    expect(obl.format).toBe("open-board-log-0.1")
    expect(obl.sessions).toHaveLength(1)
    expect(obl.sessions[0].events).toEqual([])
    expect(Number.isNaN(Date.parse(obl.sessions[0].started))).toBe(false)
    expect(Number.isNaN(Date.parse(obl.sessions[0].ended))).toBe(false)
  })
})

describe("parseLogContent", () => {
  it("returns sentence content for sentence events", () => {
    expect(
      parseLogContent({ type: "sentence", content: "hello world" }),
    ).toBe("hello world")
  })

  it("returns the button label for button/navigate events", () => {
    expect(
      parseLogContent({ type: "button", button: makeButton(), spoken: true }),
    ).toBe("happy")
    expect(
      parseLogContent({
        type: "navigate",
        button: makeButton(),
        spoken: false,
      }),
    ).toBe("happy")
  })

  it.each([
    ["home", ":home"],
    ["back", ":back"],
    ["backspace", ":backspace"],
    ["clear", ":clear"],
    ["copy", ":copy"],
  ] as [LogEvent["type"], string][])(
    "returns the action token for %s events",
    (type, token) => {
      expect(parseLogContent({ type } as LogEvent)).toBe(token)
    },
  )
})
