import * as fs from "fs"
import * as path from "path"
import * as ts from "typescript"
import * as vm from "vm"

export type RegistryPlatform = "ios" | "android"

export type ExecutorchReverbModel = {
  name: string
  modelPaths: {
    backbone: string
    codecDecoder: string
    codecEncoder?: string
  }
  tokenizerPath: string
  voices?: Record<string, string>
}

export type ExecutorchModels = {
  textToSpeech: {
    SUPERTONIC: { DEFAULT: unknown }
    KOKORO: Record<string, { DEFAULT: unknown }>
    REVERB: { DEFAULT: ExecutorchReverbModel }
  }
}

type ModuleRecord = { exports: Record<string, unknown> }

// Loads the installed react-native-executorch model registry in Node without
// the native JSI runtime, resolving DEFAULT variants for the given platform
// with the backends configured in package.json (xnnpack + coreml).
export function loadExecutorchModels(
  platform: RegistryPlatform,
): ExecutorchModels {
  const root = path.resolve(
    __dirname,
    "../node_modules/react-native-executorch/src",
  )
  const cache = new Map<string, ModuleRecord>()

  const loadTs = (file: string): Record<string, unknown> => {
    const cached = cache.get(file)
    if (cached) return cached.exports
    const source = fs.readFileSync(file, "utf8")
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    }).outputText
    const record: ModuleRecord = { exports: {} }
    cache.set(file, record)
    const requireFrom = (name: string): unknown => {
      if (name === "react-native") return { Platform: { OS: platform } }
      if (name === "./native/bridge") {
        return {
          rnexecutorchJsi: { isEmulator: false, qnnHtpArch: undefined },
        }
      }
      if (name === "./utils") {
        return {
          getRegisteredBackends: () => ["XnnpackBackend", "CoreMLBackend"],
        }
      }
      if (name.includes("whisperSpeechToText")) return { WHISPER_LANGUAGES: [] }
      if (!name.startsWith(".")) return {}
      let resolved = path.resolve(path.dirname(file), name)
      if (!resolved.endsWith(".ts")) resolved += ".ts"
      return loadTs(resolved)
    }
    const fn = vm.runInNewContext(
      `(function (exports, require, module) { ${transpiled} })`,
      { console, URL, setTimeout, clearTimeout, process, globalThis },
      { filename: file },
    ) as (
      exports: Record<string, unknown>,
      require: (name: string) => unknown,
      module: ModuleRecord,
    ) => void
    fn(record.exports, requireFrom, record)
    return record.exports
  }

  return loadTs(path.join(root, "models.ts")).models as ExecutorchModels
}

export function collectRemoteUrls(value: unknown): string[] {
  const urls = new Set<string>()
  const visit = (node: unknown) => {
    if (typeof node === "string") {
      if (/^https?:\/\//.test(node)) urls.add(node)
    } else if (Array.isArray(node)) {
      node.forEach(visit)
    } else if (node && typeof node === "object") {
      Object.values(node).forEach(visit)
    }
  }
  visit(value)
  return [...urls]
}
