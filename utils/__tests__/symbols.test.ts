import { searchSymbols } from "../symbols"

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

  it("throws a translated error when the request fails", async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
    })) as unknown as typeof fetch
    await expect(searchSymbols("dog")).rejects.toThrow(
      "Failed to fetch symbols",
    )
  })
})
