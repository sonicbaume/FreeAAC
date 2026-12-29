import type {
  SqliteAdapter,
  SqliteAdapterOpenOptions,
  SqliteDatabaseAdapter,
  SqliteOpenResult,
  SqliteStatementAdapter,
} from "@willwade/aac-processors/browser"
import type {
  SQLiteBindParams,
  SQLiteBindValue,
  SQLiteDatabase,
  SQLiteStatement,
} from "expo-sqlite"

type SqliteInput = Parameters<SqliteAdapter["open"]>[0]

const toBytes = async (
  input: SqliteInput,
  options: SqliteAdapterOpenOptions,
): Promise<Uint8Array> => {
  if (typeof input === "string") {
    if (!options.fileAdapter)
      throw new Error(
        "A file adapter is required to open SQLite files by path.",
      )
    return await options.fileAdapter.readBinaryFromInput(input)
  }
  if (input instanceof Uint8Array) return input
  return new Uint8Array(input)
}

const normalizeParam = (value: unknown): SQLiteBindValue => {
  if (value === undefined || value === null) return null
  if (typeof value === "boolean") return value ? 1 : 0
  if (typeof value === "bigint") return Number(value)
  if (typeof value === "string" || typeof value === "number") return value
  if (value instanceof Uint8Array) return value
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  return String(value)
}

const normalizeParams = (params: unknown[]): SQLiteBindParams =>
  params.map(normalizeParam)

const createDatabaseAdapter = (db: SQLiteDatabase): SqliteDatabaseAdapter => {
  const statements = new Set<SQLiteStatement>()

  return {
    async prepare(sql: string): Promise<SqliteStatementAdapter> {
      const statement = await db.prepareAsync(sql)
      statements.add(statement)
      let finalized = false
      return {
        async all(...params: unknown[]) {
          const result = await statement.executeAsync(normalizeParams(params))
          return await result.getAllAsync()
        },
        async get(...params: unknown[]) {
          const result = await statement.executeAsync(normalizeParams(params))
          return (await result.getFirstAsync()) ?? undefined
        },
        async run(...params: unknown[]) {
          const result = await statement.executeAsync(normalizeParams(params))
          return {
            changes: result.changes,
            lastInsertRowId: result.lastInsertRowId,
            lastInsertRowid: result.lastInsertRowId,
          }
        },
        async finalize() {
          if (finalized) return
          finalized = true
          statements.delete(statement)
          await statement.finalizeAsync()
        },
      }
    },
    async exec(sql: string) {
      await db.execAsync(sql)
    },
    async close() {
      for (const statement of statements) {
        try {
          await statement.finalizeAsync()
        } catch {
          // The database close will clean up any remaining statements.
        }
      }
      statements.clear()
      await db.closeAsync()
    },
  }
}

export const sqliteAdapter: SqliteAdapter = {
  async open(
    input: SqliteInput,
    options: SqliteAdapterOpenOptions = {},
  ): Promise<SqliteOpenResult> {
    const bytes = await toBytes(input, options)
    const SQLite = await import("expo-sqlite")
    const db = await SQLite.deserializeDatabaseAsync(bytes)
    return { db: createDatabaseAdapter(db) }
  },
}
