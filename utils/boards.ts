import { AACSemanticIntent } from "@willwade/aac-processors/browser"
import { nanoid } from "nanoid/non-secure"
import { PageItem } from "../stores/boards"
import i18n from "./i18n"
import { BoardButton, BoardPage, BoardTree } from "./types"
import { uuid } from "./uuid"

export const getHomePageId = (tree: BoardTree): string => {
  const defaultPageId =
    tree.metadata.defaultHomePageId ?? Object.keys(tree.pages)[0]
  if (!(defaultPageId in tree.pages))
    throw new Error(i18n.t("errors.couldNotFindDefaultPage"))
  return defaultPageId
}

export const ensureValidBoardRoot = (tree: BoardTree): void => {
  const pages = Object.values(tree.pages)
  if (pages.length === 0) return

  const missingRootId = tree.rootId
  const rootPage = missingRootId ? tree.pages[missingRootId] : undefined
  const dashboardId = tree.metadata?.dashboardId
  const fallback =
    rootPage ??
    pages.find(
      (page) => page.id !== dashboardId && (page.buttons?.length ?? 0) > 0,
    ) ??
    pages.find((page) => page.id !== dashboardId) ??
    pages[0]

  if (!rootPage) tree.rootId = fallback.id

  const defaultPageId = tree.metadata?.defaultHomePageId
  if (!defaultPageId || !tree.pages[defaultPageId]) {
    tree.metadata = { ...tree.metadata, defaultHomePageId: fallback.id }
  }

  if (rootPage || !missingRootId) return

  for (const page of pages) {
    for (const button of page.buttons ?? []) {
      if (button.targetPageId === missingRootId)
        button.targetPageId = fallback.id
      const action = button.semanticAction
      if (action?.targetId === missingRootId) action.targetId = fallback.id
      const navFallback = action?.fallback as
        | { targetPageId?: string }
        | undefined
      if (navFallback?.targetPageId === missingRootId)
        navFallback.targetPageId = fallback.id
    }
  }
}

export const generateNewButton = (pageId: string): BoardButton => {
  return {
    id: `${pageId}::${nanoid()}`,
    label: "",
    message: "",
    type: "SPEAK",
    action: { type: "SPEAK" },
    semanticAction: {
      intent: AACSemanticIntent.SPEAK_TEXT,
    },
  }
}

export const generateNewPage = (
  rows: number,
  cols: number,
  parentId: string | null,
  numPages = 0,
  pageName = "",
): BoardPage => {
  const grid = Array(rows)
    .fill(null)
    .map(() => Array(cols).fill(undefined))
  const name = pageName || i18n.t("pages.defaultName", { number: numPages + 1 })
  return {
    id: uuid(),
    name,
    grid,
    parentId,
    buttons: [],
    images: [],
    sounds: [],
  }
}

export const generateNewBoard = (
  rows: number,
  cols: number,
): {
  tree: BoardTree
  pages: PageItem[]
} => {
  const page = generateNewPage(rows, cols, null)
  const tree: BoardTree = {
    pages: {
      [page.id]: page,
    },
    metadata: {
      defaultHomePageId: page.id,
    },
    rootId: page.id,
    toolbarId: null,
    dashboardId: page.id,
  }
  return {
    tree,
    pages: [
      {
        id: page.id,
        name: page.name,
        path: `${page.id}.obf`,
      },
    ],
  }
}
