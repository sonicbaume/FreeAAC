import * as https from "https"
import { URL } from "url"
import {
  collectRemoteUrls,
  loadExecutorchModels,
  type ExecutorchReverbModel,
  type RegistryPlatform,
} from "../../test/executorchRegistry"
import {
  getTtsModelDownloadSizeBytes,
  getTtsModelDownloadSizeMB,
  ttsModelDownloadSizesMB,
  type NeuralSpeechEngine,
} from "../ttsModelSizes"

const TEST_TIMEOUT_MS = 180000
const TOLERANCE = 0.1
const MAX_CONCURRENCY = 6

const MB = 1024 * 1024
const sizeCache = new Map<string, Promise<number>>()

const requestHead = (url: string, redirects = 0): Promise<number> =>
  new Promise((resolve, reject) => {
    const req = https.request(url, { method: "HEAD" }, (res) => {
      res.resume()
      const linked = res.headers["x-linked-size"]
      const linkedSize = Number(Array.isArray(linked) ? linked[0] : linked)
      if (Number.isFinite(linkedSize) && linkedSize > 0) {
        resolve(linkedSize)
        return
      }
      if (
        res.statusCode &&
        res.statusCode >= 300 &&
        res.statusCode < 400 &&
        res.headers.location &&
        redirects < 5
      ) {
        const nextUrl = new URL(res.headers.location, url).toString()
        resolve(requestHead(nextUrl, redirects + 1))
        return
      }
      const length = Number(res.headers["content-length"])
      resolve(Number.isFinite(length) && length > 0 ? length : 0)
    })
    req.setTimeout(20000, () =>
      req.destroy(new Error(`HEAD timed out: ${url}`)),
    )
    req.on("error", reject)
    req.end()
  })

const fetchSize = (url: string) => {
  const cached = sizeCache.get(url)
  if (cached) return cached
  const promise = (async () => {
    let lastError: unknown
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await requestHead(url)
      } catch (error) {
        lastError = error
      }
    }
    throw lastError
  })()
  sizeCache.set(url, promise)
  return promise
}

const sumSizes = async (urls: string[]) => {
  const sizes = new Array<number>(urls.length).fill(0)
  let next = 0
  const worker = async () => {
    while (next < urls.length) {
      const index = next++
      sizes[index] = await fetchSize(urls[index])
    }
  }
  const workers = Array.from(
    { length: Math.min(MAX_CONCURRENCY, urls.length) },
    () => worker(),
  )
  await Promise.all(workers)
  return sizes.reduce((total, size) => total + size, 0)
}

type SizeCase = {
  engine: NeuralSpeechEngine
  label: string
  urls: string[]
}

const reverbPresetConfig = (reverb: ExecutorchReverbModel) => ({
  name: reverb.name,
  modelPaths: {
    backbone: reverb.modelPaths.backbone,
    codecDecoder: reverb.modelPaths.codecDecoder,
  },
  tokenizerPath: reverb.tokenizerPath,
  voices: reverb.voices,
})

const reverbCloneConfig = (reverb: ExecutorchReverbModel) => ({
  name: reverb.name,
  modelPaths: reverb.modelPaths,
  tokenizerPath: reverb.tokenizerPath,
  voices: reverb.voices,
})

const modelSizeCases = (platform: RegistryPlatform): SizeCase[] => {
  const models = loadExecutorchModels(platform)
  const tts = models.textToSpeech
  const reverb = tts.REVERB.DEFAULT
  const cases: SizeCase[] = [
    {
      engine: "supertonic",
      label: `${platform}:supertonic`,
      urls: collectRemoteUrls(tts.SUPERTONIC.DEFAULT),
    },
    {
      engine: "reverb",
      label: `${platform}:reverb`,
      urls: collectRemoteUrls(reverbPresetConfig(reverb)),
    },
    {
      engine: "cloned",
      label: `${platform}:cloned`,
      urls: collectRemoteUrls(reverbCloneConfig(reverb)),
    },
  ]
  for (const [language, group] of Object.entries(tts.KOKORO)) {
    if (language === "DEFAULT") continue
    cases.push({
      engine: "kokoro",
      label: `${platform}:kokoro:${language}`,
      urls: collectRemoteUrls(group.DEFAULT),
    })
  }
  return cases
}

describe("TTS model download sizes", () => {
  jest.setTimeout(TEST_TIMEOUT_MS)

  it("only reports sizes for neural engines", () => {
    expect(getTtsModelDownloadSizeMB("device")).toBeUndefined()
    expect(getTtsModelDownloadSizeMB("kokoro")).toBe(
      ttsModelDownloadSizesMB.kokoro,
    )
    expect(getTtsModelDownloadSizeMB("cloned")).toBe(
      ttsModelDownloadSizesMB.cloned,
    )
  })

  it("matches the real ExecuTorch model sizes within tolerance", async () => {
    const cases = [...modelSizeCases("ios"), ...modelSizeCases("android")]
    const failures: {
      label: string
      actualMB: number
      expectedMB: number
      deviationPercent: number
    }[] = []

    for (const testCase of cases) {
      const actualBytes = await sumSizes(testCase.urls)
      const expectedBytes = getTtsModelDownloadSizeBytes(testCase.engine)
      const deviation =
        actualBytes > 0 ?
          Math.abs(actualBytes - expectedBytes) / expectedBytes
        : Infinity
      if (deviation > TOLERANCE) {
        failures.push({
          label: testCase.label,
          actualMB: Number((actualBytes / MB).toFixed(1)),
          expectedMB: ttsModelDownloadSizesMB[testCase.engine],
          deviationPercent: Number((deviation * 100).toFixed(1)),
        })
      }
    }

    expect(failures).toEqual([])
  })
})
