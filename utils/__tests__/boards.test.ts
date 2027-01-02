import { AACSemanticIntent } from "@willwade/aac-processors/browser"
import {
  ensureValidBoardRoot,
  generateNewBoard,
  generateNewButton,
  generateNewPage,
  getHomePageId,
} from "../boards"
import { BoardTree } from "../types"

describe("generateNewPage", () => {
  it("creates a rows x cols grid of empty cells", () => {
    const page = generateNewPage(2, 3, null)
    expect(page.grid).toHaveLength(2)
    for (const row of page.grid) {
      expect(row).toHaveLength(3)
      expect(row.every((cell) => cell === undefined)).toBe(true)
    }
    expect(page.buttons).toEqual([])
    expect(page.images).toEqual([])
    expect(page.sounds).toEqual([])
    expect(page.parentId).toBeNull()
  })

  it("rows of the grid are independent arrays", () => {
    const page = generateNewPage(2, 2, null)
    expect(page.grid[0]).not.toBe(page.grid[1])
  })

  it("defaults the name from numPages and honours an explicit name", () => {
    expect(generateNewPage(1, 1, null, 0).name).toBe("Page 1")
    expect(generateNewPage(1, 1, "parent", 4).name).toBe("Page 5")
    expect(generateNewPage(1, 1, null, 0, "Home").name).toBe("Home")
    expect(generateNewPage(1, 1, "parent").parentId).toBe("parent")
  })

  it("generates a non-empty id", () => {
    expect(generateNewPage(1, 1, null).id.length).toBeGreaterThan(0)
  })
})

describe("generateNewButton", () => {
  it("prefixes the id with the page id and defaults to a speak button", () => {
    const button = generateNewButton("page1")
    expect(button.id.startsWith("page1::")).toBe(true)
    expect(button.id.length).toBeGreaterThan("page1::".length)
    expect(button.label).toBe("")
    expect(button.message).toBe("")
    expect(button.type).toBe("SPEAK")
    expect(button.action).toEqual({ type: "SPEAK" })
    expect(button.semanticAction?.intent).toBe(AACSemanticIntent.SPEAK_TEXT)
  })

  it("generates unique ids", () => {
    const ids = new Set(
      Array.from({ length: 100 }, () => generateNewButton("p").id),
    )
    expect(ids.size).toBe(100)
  })
})

describe("generateNewBoard", () => {
  it("creates a single-page tree whose page is the home page", () => {
    const { tree, pages } = generateNewBoard(3, 4)
    const pageIds = Object.keys(tree.pages)
    expect(pageIds).toHaveLength(1)
    const [pageId] = pageIds
    expect(tree.metadata.defaultHomePageId).toBe(pageId)
    expect(tree.rootId).toBe(pageId)
    expect(tree.dashboardId).toBe(pageId)
    expect(tree.toolbarId).toBeNull()
    expect(tree.pages[pageId].grid).toHaveLength(3)
    expect(tree.pages[pageId].grid[0]).toHaveLength(4)
    expect(pages).toEqual([
      { id: pageId, name: tree.pages[pageId].name, path: pageId + ".obf" },
    ])
  })
})

describe("getHomePageId", () => {
  const treeWith = (metadata: object, pageIds: string[]) =>
    ({
      metadata,
      pages: Object.fromEntries(pageIds.map((id) => [id, {}])),
    }) as unknown as BoardTree

  it("returns the explicit default home page", () => {
    expect(
      getHomePageId(treeWith({ defaultHomePageId: "b" }, ["a", "b"])),
    ).toBe("b")
  })

  it("falls back to the first page when no default is set", () => {
    expect(getHomePageId(treeWith({}, ["a", "b"]))).toBe("a")
  })

  it("throws when the default home page is not in the tree", () => {
    expect(() =>
      getHomePageId(treeWith({ defaultHomePageId: "missing" }, ["a"])),
    ).toThrow("Could not find default page")
  })
})

describe("ensureValidBoardRoot", () => {
  const makeTree = (
    pages: Record<string, unknown>,
    rootId: string,
    dashboardId?: string,
  ) =>
    ({
      pages,
      metadata: { defaultHomePageId: rootId, dashboardId },
      rootId,
      toolbarId: null,
      dashboardId,
    }) as unknown as BoardTree

  it("keeps a root that exists in the tree", () => {
    const tree = makeTree({ p1: { id: "p1", buttons: [] } }, "p1")
    ensureValidBoardRoot(tree)
    expect(tree.rootId).toBe("p1")
  })

  it("repairs a stale default home page when the root is valid", () => {
    const tree = makeTree({ p1: { id: "p1", buttons: [] } }, "p1")
    tree.metadata.defaultHomePageId = "missing"
    ensureValidBoardRoot(tree)
    expect(tree.rootId).toBe("p1")
    expect(tree.metadata.defaultHomePageId).toBe("p1")
  })

  it("falls back to the first non-dashboard page with buttons when the root is missing", () => {
    const targetButton = {
      id: "btn",
      targetPageId: "missing",
      semanticAction: {
        targetId: "missing",
        fallback: { targetPageId: "missing" },
      },
    }
    const tree = makeTree(
      {
        dashboard: { id: "dashboard", buttons: [] },
        main: { id: "main", buttons: [targetButton] },
        empty: { id: "empty", buttons: [] },
      },
      "missing",
      "dashboard",
    )

    ensureValidBoardRoot(tree)

    expect(tree.rootId).toBe("main")
    expect(tree.metadata.defaultHomePageId).toBe("main")
    expect(targetButton.targetPageId).toBe("main")
    expect(targetButton.semanticAction.targetId).toBe("main")
    expect(
      (targetButton.semanticAction.fallback as { targetPageId?: string })
        .targetPageId,
    ).toBe("main")
  })

  it("repairs a stale action fallback even when the action target is valid", () => {
    const targetButton = {
      id: "btn",
      targetPageId: "main",
      semanticAction: {
        targetId: "main",
        fallback: { targetPageId: "missing" },
      },
    }
    const tree = makeTree(
      { main: { id: "main", buttons: [targetButton] } },
      "missing",
    )

    ensureValidBoardRoot(tree)

    expect(tree.rootId).toBe("main")
    expect(targetButton.targetPageId).toBe("main")
    expect(targetButton.semanticAction.targetId).toBe("main")
    expect(targetButton.semanticAction.fallback.targetPageId).toBe("main")
  })
})
