import { usePrefsStore } from "../../stores/prefs"

describe("prefs store intro tour", () => {
  beforeEach(() => {
    usePrefsStore.setState({ isFirstTime: true })
  })

  it("records whether the user has seen the intro tour", () => {
    expect(usePrefsStore.getState().isFirstTime).toBe(true)

    usePrefsStore.getState().actions.setIsFirstTime(false)

    expect(usePrefsStore.getState().isFirstTime).toBe(false)
  })

  it("ignores a non-boolean isFirstTime when importing preferences", () => {
    const { importPrefs } = usePrefsStore.getState().actions
    importPrefs({ isFirstTime: "no" })
    expect(usePrefsStore.getState().isFirstTime).toBe(true)
  })
})
