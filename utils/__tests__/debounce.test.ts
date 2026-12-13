import { handleDebounce } from "../debounce"
import { uuid } from "../uuid"

describe("handleDebounce", () => {
  let now = 100000
  let nowSpy: jest.SpyInstance
  let debugSpy: jest.SpyInstance

  beforeEach(() => {
    now = 100000
    nowSpy = jest.spyOn(Date, "now").mockImplementation(() => now)
    debugSpy = jest.spyOn(console, "debug").mockImplementation(() => undefined)
  })

  afterEach(() => {
    nowSpy.mockRestore()
    debugSpy.mockRestore()
  })

  it("runs the action and updates the ref outside the window", () => {
    const ref = { current: 0 }
    const action = jest.fn()
    handleDebounce(action, 2, ref)
    expect(action).toHaveBeenCalledTimes(1)
    expect(ref.current).toBe(now)
  })

  it("suppresses the action within the window and leaves the ref unchanged", () => {
    const ref = { current: now - 1000 }
    const action = jest.fn()
    handleDebounce(action, 2, ref)
    expect(action).not.toHaveBeenCalled()
    expect(ref.current).toBe(now - 1000)
    expect(debugSpy).toHaveBeenCalledWith("debounce")
  })

  it("runs again once the window has elapsed (boundary inclusive)", () => {
    const ref = { current: now - 2000 }
    const action = jest.fn()
    handleDebounce(action, 2, ref)
    expect(action).toHaveBeenCalledTimes(1)
    expect(ref.current).toBe(now)
  })

  it("always runs when no window is configured", () => {
    const ref = { current: now }
    const action = jest.fn()
    handleDebounce(action, undefined, ref)
    handleDebounce(action, undefined, ref)
    expect(action).toHaveBeenCalledTimes(2)
  })

  it("always runs for a zero window", () => {
    const ref = { current: now }
    const action = jest.fn()
    handleDebounce(action, 0, ref)
    expect(action).toHaveBeenCalledTimes(1)
  })
})

describe("uuid", () => {
  it("generates 10-character alphanumeric ids", () => {
    const ids = Array.from({ length: 200 }, () => uuid())
    for (const id of ids) {
      expect(id).toMatch(/^[0-9A-Za-z]{10}$/)
    }
  })

  it("generates unique ids", () => {
    const ids = Array.from({ length: 1000 }, () => uuid())
    expect(new Set(ids).size).toBe(ids.length)
  })
})
