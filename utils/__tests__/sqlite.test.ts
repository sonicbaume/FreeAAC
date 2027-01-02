import * as SQLite from "expo-sqlite"
import type { FileAdapter } from "@willwade/aac-processors/browser"
import { sqliteAdapter } from "../sqlite"

jest.mock("expo-sqlite", () => {
  const statement = {
    executeAsync: jest.fn(),
    finalizeAsync: jest.fn(async () => undefined),
  }
  const db = {
    prepareAsync: jest.fn(async () => statement),
    execAsync: jest.fn(async () => undefined),
    closeAsync: jest.fn(async () => undefined),
  }
  const deserializeDatabaseAsync = jest.fn(async () => db)
  return {
    deserializeDatabaseAsync,
    __mock: { statement, db, deserializeDatabaseAsync },
  }
})

const mock = (
  SQLite as unknown as {
    __mock: {
      statement: {
        executeAsync: jest.Mock
        finalizeAsync: jest.Mock
      }
      db: {
        prepareAsync: jest.Mock
        execAsync: jest.Mock
        closeAsync: jest.Mock
      }
      deserializeDatabaseAsync: jest.Mock
    }
  }
).__mock

describe("expo-sqlite adapter", () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it("opens database bytes with an in-memory expo-sqlite database", async () => {
    const bytes = new Uint8Array([1, 2, 3])
    const result = await sqliteAdapter.open(bytes)
    expect(mock.deserializeDatabaseAsync).toHaveBeenCalledWith(bytes)
    expect(result.db).toBeDefined()
  })

  it("reads string inputs through the file adapter", async () => {
    const bytes = new Uint8Array([4, 5])
    const fileAdapter = {
      readBinaryFromInput: jest.fn(async () => bytes),
    } as unknown as FileAdapter

    await sqliteAdapter.open("boards/example.sps", { fileAdapter })

    expect(fileAdapter.readBinaryFromInput).toHaveBeenCalledWith(
      "boards/example.sps",
    )
    expect(mock.deserializeDatabaseAsync).toHaveBeenCalledWith(bytes)
  })

  it("requires a file adapter for string inputs", async () => {
    await expect(sqliteAdapter.open("boards/example.sps")).rejects.toThrow(
      "A file adapter is required",
    )
  })

  it("wraps statements and forwards bind parameters as an array", async () => {
    const rows = [{ id: 1, data: new Uint8Array([1]) }]
    const getAllAsync = jest.fn(async () => rows)
    mock.statement.executeAsync.mockResolvedValueOnce({
      lastInsertRowId: 7,
      changes: 2,
      getAllAsync,
      getFirstAsync: async () => rows[0],
      async *[Symbol.asyncIterator]() {
        for (const row of rows) yield row
      },
    })
    const result = await sqliteAdapter.open(new Uint8Array())
    const statement = await result.db.prepare("SELECT * FROM Page WHERE Id = ?")
    const all = await statement.all(1, undefined, true)

    expect(mock.db.prepareAsync).toHaveBeenCalledWith(
      "SELECT * FROM Page WHERE Id = ?",
    )
    expect(mock.statement.executeAsync).toHaveBeenCalledWith([
      1,
      undefined,
      true,
    ])
    expect(getAllAsync).not.toHaveBeenCalled()
    expect(all).toEqual(rows)
  })

  it("returns undefined from get when there is no row", async () => {
    mock.statement.executeAsync.mockResolvedValueOnce({
      lastInsertRowId: 0,
      changes: 0,
      getAllAsync: async () => [],
      getFirstAsync: async () => null,
    })
    const result = await sqliteAdapter.open(new Uint8Array())
    const statement = await result.db.prepare("SELECT * FROM Page")
    expect(await statement.get()).toBeUndefined()
  })

  it("supports writes, exec and closing", async () => {
    mock.statement.executeAsync.mockResolvedValueOnce({
      lastInsertRowId: 7,
      changes: 2,
      getAllAsync: async () => [],
      getFirstAsync: async () => null,
    })
    const result = await sqliteAdapter.open(new Uint8Array())
    const statement = await result.db.prepare("UPDATE Page SET Name = ?")
    expect(await statement.run("Home")).toEqual({
      changes: 2,
      lastInsertRowId: 7,
      lastInsertRowid: 7,
    })

    await result.db.exec("BEGIN")
    expect(mock.db.execAsync).toHaveBeenCalledWith("BEGIN")

    await result.db.close()
    expect(mock.statement.finalizeAsync).toHaveBeenCalled()
    expect(mock.db.closeAsync).toHaveBeenCalled()
  })

  it("finalizes prepared statements explicitly and idempotently", async () => {
    const result = await sqliteAdapter.open(new Uint8Array())
    const statement = await result.db.prepare("SELECT 1")

    await statement.finalize?.()
    expect(mock.statement.finalizeAsync).toHaveBeenCalledTimes(1)

    await statement.finalize?.()
    expect(mock.statement.finalizeAsync).toHaveBeenCalledTimes(1)

    await result.db.close()
    expect(mock.statement.finalizeAsync).toHaveBeenCalledTimes(1)
  })
})
