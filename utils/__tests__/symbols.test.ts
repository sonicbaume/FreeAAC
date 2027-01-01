import i18n from "../i18n"
import { fetchSymbolData, searchSymbols } from "../symbols"

const originalFetch = global.fetch

afterEach(() => {
  global.fetch = originalFetch
  jest.restoreAllMocks()
})

describe("searchSymbols", () => {
  it("returns no results without querying for empty text", async () => {
    const fetchMock = jest.fn()
    global.fetch = fetchMock as unknown as typeof fetch
    await expect(searchSymbols("")).resolves.toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("queries the sensoryapphouse API and maps SVG results", async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        results: [
          {
            id: "03 Diversity and Inclusion/Disability/guide-dog",
            path: "03 Diversity and Inclusion/Disability/guide-dog.svg",
            name: "guide-dog",
            localizedName: "guide-dog",
            category: "03 Diversity and Inclusion",
            localizedCategory: "03 Diversity and Inclusion",
            collection: "fluent",
            sourceCollection: "fluent",
            availableIn: ["fluent"],
            mtime: null,
            svgUrl:
              "/api/v1/svg/fluent/03%20Diversity%20and%20Inclusion%2FDisability%2Fguide-dog.svg",
          },
        ],
      }),
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    const results = await searchSymbols("dog")

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const url = new URL((fetchMock.mock.calls[0] as unknown[])[0] as string)
    expect(url.origin + url.pathname).toBe(
      "https://symbols.sensoryapphouse.com/api/v1/search",
    )
    expect(url.searchParams.get("q")).toBe("dog")
    expect(url.searchParams.get("lang")).toBe("en")
    expect(url.searchParams.get("limit")).toBe("50")
    expect(url.searchParams.get("style")).toBe("fluent")
    expect(url.searchParams.has("gender")).toBe(false)
    expect(url.searchParams.get("plurals")).toBe("true")
    expect(url.searchParams.get("adult")).toBe("false")
    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({
      content_type: "image/svg+xml",
      data_url:
        "https://symbols.sensoryapphouse.com/api/v1/svg/fluent/03%20Diversity%20and%20Inclusion%2FDisability%2Fguide-dog.svg",
      path: "guide-dog.svg",
      url: "https://symbols.sensoryapphouse.com/api/v1/svg/fluent/03%20Diversity%20and%20Inclusion%2FDisability%2Fguide-dog.svg",
    })
    expect(results[0].id).toBeTruthy()
  })

  it("passes style, gender, and adult filters", async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ results: [] }),
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    await searchSymbols("dog", {
      style: "library_alien",
      gender: "female",
      adult: true,
    })

    const url = new URL((fetchMock.mock.calls[0] as unknown[])[0] as string)
    expect(url.searchParams.get("style")).toBe("library_alien")
    expect(url.searchParams.get("gender")).toBe("female")
    expect(url.searchParams.get("adult")).toBe("true")
  })

  it("uses the current app language and includes plurals", async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ results: [] }),
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    await i18n.changeLanguage("de")
    try {
      await searchSymbols("Würste")
    } finally {
      await i18n.changeLanguage("en")
    }

    const url = new URL((fetchMock.mock.calls[0] as unknown[])[0] as string)
    expect(url.searchParams.get("lang")).toBe("de")
    expect(url.searchParams.get("plurals")).toBe("true")
  })

  it("passes the male gender filter", async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ results: [] }),
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    await searchSymbols("teacher", { gender: "male" })

    const url = new URL((fetchMock.mock.calls[0] as unknown[])[0] as string)
    expect(url.searchParams.get("gender")).toBe("male")
  })

  it("passes pagination params", async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ results: [] }),
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    await searchSymbols("dog", { page: 3, limit: 25 })

    const url = new URL((fetchMock.mock.calls[0] as unknown[])[0] as string)
    expect(url.searchParams.get("page")).toBe("3")
    expect(url.searchParams.get("limit")).toBe("25")
  })

  it("stores fetched SVG symbols as embedded data", async () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48"><rect width="64" height="48"/></svg>'
    const svgBytes = new TextEncoder().encode(svg)
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => "image/svg+xml; charset=utf-8" },
      arrayBuffer: async () => svgBytes.buffer,
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    const image = await fetchSymbolData({
      id: "symbol-1",
      content_type: "image/svg+xml",
      data_url: "https://example.com/symbol.svg",
      path: "symbol.svg",
      url: "https://example.com/symbol.svg",
    })

    expect(fetchMock).toHaveBeenCalledWith("https://example.com/symbol.svg")
    expect(image.content_type).toBe("image/svg+xml")
    expect(image.data).toBe(
      `data:image/svg+xml;base64,${Buffer.from(svgBytes).toString("base64")}`,
    )
    expect(image.url).toBeUndefined()
    expect(image.data_url).toBeUndefined()
    expect(image.width).toBe(64)
    expect(image.height).toBe(48)
  })

  it("stores fetched raster symbols with their actual mime type", async () => {
    const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00])
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => "image/webp" },
      arrayBuffer: async () => webpBytes.buffer,
    })) as unknown as typeof fetch

    const image = await fetchSymbolData({
      id: "symbol-2",
      content_type: "image/svg+xml",
      path: "dog.webp",
      url: "https://example.com/dog.webp",
    })

    expect(image.content_type).toBe("image/webp")
    expect(image.data).toBe(
      `data:image/webp;base64,${Buffer.from(webpBytes).toString("base64")}`,
    )
    expect(image.url).toBeUndefined()
    expect(image.data_url).toBeUndefined()
  })

  it("throws when fetching symbol data fails", async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 500,
    })) as unknown as typeof fetch

    await expect(
      fetchSymbolData({
        id: "symbol-1",
        url: "https://example.com/symbol.svg",
      }),
    ).rejects.toThrow("Failed to fetch symbols")
  })

  it("retries after Retry-After when rate limited", async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: { get: () => "0" },
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ results: [] }),
      })
    global.fetch = fetchMock as unknown as typeof fetch

    await expect(searchSymbols("dog")).resolves.toEqual([])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("forwards the abort signal to fetch", async () => {
    const controller = new AbortController()
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ results: [] }),
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    await searchSymbols("dog", { signal: controller.signal })

    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), {
      signal: controller.signal,
    })
  })

  it("aborts retry waits when the signal is aborted", async () => {
    const controller = new AbortController()
    const fetchMock = jest.fn(async () => ({
      ok: false,
      status: 429,
      headers: { get: () => "10" },
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    const promise = searchSymbols("dog", { signal: controller.signal })
    await new Promise((resolve) => setTimeout(resolve, 0))
    controller.abort()

    await expect(promise).rejects.toMatchObject({ name: "AbortError" })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("gives up after repeated rate-limit responses", async () => {
    const fetchMock = jest.fn(async () => ({
      ok: false,
      status: 429,
      headers: { get: () => "0" },
    }))
    global.fetch = fetchMock as unknown as typeof fetch

    await expect(searchSymbols("dog")).rejects.toThrow(
      "Failed to fetch symbols",
    )
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it("throws a translated error when the request fails", async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
    })) as unknown as typeof fetch
    await expect(searchSymbols("dog")).rejects.toThrow(
      "Failed to fetch symbols",
    )
  })
})
