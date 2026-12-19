import { spawnSync } from "child_process"
import * as fs from "fs"
import * as os from "os"
import * as path from "path"

const VALIDATOR_DIR = path.resolve(__dirname, "../tools/open-board-validator")
const VALIDATOR_BIN = path.join(
  VALIDATOR_DIR,
  "target/release/open-board-validator",
)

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
      `Failed to build open board validator with ${cargo}: ${result.error ?? result.stderr}`,
    )
  }
}

export type ValidationIssue = {
  severity: "error" | "warning"
  path: string
  message: string
}

export type ValidationReport = {
  path: string
  valid: boolean
  error?: string
  issues: ValidationIssue[]
}

export const validateFiles = (entries: [string, Uint8Array][]) => {
  ensureValidator()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "freeaac-format-"))
  try {
    const paths = entries.map(([name, data]) => {
      const filePath = path.join(dir, name)
      fs.writeFileSync(filePath, data)
      return filePath
    })
    const result = spawnSync(VALIDATOR_BIN, paths, { encoding: "utf-8" })
    if (result.status !== 0) {
      throw new Error(
        `Open board validator failed (${result.status}): ${result.error ?? result.stderr}`,
      )
    }
    return JSON.parse(result.stdout) as ValidationReport[]
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

export const expectValid = (report: ValidationReport) => {
  const errors = report.issues.filter((issue) => issue.severity === "error")
  expect({ path: report.path, error: report.error, errors }).toEqual({
    path: report.path,
    error: undefined,
    errors: [],
  })
  expect(report.valid).toBe(true)
}
