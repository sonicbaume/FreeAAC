import { SpeechOptions as ExpoSpeechOptions } from "expo-speech"
import { Platform } from "react-native"
import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import {
  BackButton,
  defaultBackButton,
  defaultImageMaxLength,
  defaultTileSpacing,
} from "../utils/consts"
import {
  applyLanguage,
  supportedLanguages,
  type LanguageCode,
} from "../utils/i18n"
import { zustandStorage } from "./middleware"

export const buttonViewOptions = ["both", "symbol", "text"] as const
export type ButtonViewOption = (typeof buttonViewOptions)[number]

export const speechEngines = [
  "device",
  "supertonic",
  "kokoro",
  "reverb",
  "cloned",
] as const
export type SpeechEngine = (typeof speechEngines)[number]

export const imageFormats = ["webp", "jpeg", "png"] as const
export type ImageFormat = (typeof imageFormats)[number]

export interface SpeechOptions extends Omit<ExpoSpeechOptions, "language"> {
  pitch: number
  rate: number
  voice?: string
  engine: SpeechEngine
}

export const preventExitOptions = [undefined, "hold", "tap"] as const
export type PreventExitOption = (typeof preventExitOptions)[number]

interface PrefsState {
  playOnPress: boolean
  labelLocation: "top" | "bottom"
  messageWindowLocation: "top" | "bottom"
  buttonView: ButtonViewOption
  speechOptions: SpeechOptions
  clearMessageOnPlay: boolean
  goHomeOnPress: boolean
  showShareButton: boolean
  showBackspace: boolean
  tileSpacing: number
  debounceTime: number | undefined
  backButton: BackButton
  preventExit: PreventExitOption
  defaultBoardId: string | undefined
  vocaliseLinkButtons: boolean
  resizeImages: boolean
  imageFormat: ImageFormat
  imageMaxLength: number
  language: string | undefined
  isFirstTime: boolean
  actions: {
    togglePlayOnPress: () => void
    setMessageWindowLocation: (location: "top" | "bottom") => void
    setLabelLocation: (location: "top" | "bottom") => void
    setButtonView: (view: ButtonViewOption) => void
    setSpeechOptions: (options: Partial<SpeechOptions>) => void
    toggleClearMessageOnPlay: () => void
    toggleGoHomeOnPress: () => void
    toggleShowShareButton: () => void
    toggleShowBackspace: () => void
    setTileSpacing: (tileSpacing: number) => void
    setDebounceTime: (value: number | undefined) => void
    setBackButton: (value: BackButton) => void
    setDefaultBoardId: (value: string | undefined) => void
    importPrefs: (prefs: unknown) => void
    setPreventExit: (value: PreventExitOption) => void
    toggleVocaliseLinkButtons: () => void
    toggleResizeImages: () => void
    setImageFormat: (format: ImageFormat) => void
    setImageMaxLength: (maxLength: number) => void
    setLanguage: (language: string | undefined) => void
    setIsFirstTime: (isFirstTime: boolean) => void
  }
}

const parseLanguage = (language: unknown): LanguageCode | undefined =>
  supportedLanguages.find(({ code }) => code === language)?.code

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set, get) => ({
      playOnPress: true,
      labelLocation: "bottom",
      messageWindowLocation: "top",
      buttonView: "both",
      speechOptions: {
        pitch: 1,
        rate: 1,
        voice: undefined,
        engine: "device",
      },
      clearMessageOnPlay: false,
      goHomeOnPress: false,
      showShareButton: false,
      showBackspace: true,
      tileSpacing: defaultTileSpacing,
      debounceTime: undefined,
      backButton: defaultBackButton,
      preventExit: undefined,
      defaultBoardId: undefined,
      vocaliseLinkButtons: false,
      resizeImages: true,
      imageFormat: "webp",
      imageMaxLength: defaultImageMaxLength,
      language: undefined,
      isFirstTime: true,
      actions: {
        togglePlayOnPress: () => set({ playOnPress: !get().playOnPress }),
        setMessageWindowLocation: (location: "top" | "bottom") =>
          set({ messageWindowLocation: location }),
        setLabelLocation: (location: "top" | "bottom") =>
          set({ labelLocation: location }),
        setButtonView: (view: ButtonViewOption) => set({ buttonView: view }),
        setSpeechOptions: (options: Partial<SpeechOptions>) =>
          set({ speechOptions: { ...get().speechOptions, ...options } }),
        toggleClearMessageOnPlay: () =>
          set({ clearMessageOnPlay: !get().clearMessageOnPlay }),
        toggleGoHomeOnPress: () => set({ goHomeOnPress: !get().goHomeOnPress }),
        toggleShowShareButton: () =>
          set({ showShareButton: !get().showShareButton }),
        toggleShowBackspace: () => set({ showBackspace: !get().showBackspace }),
        setTileSpacing: (tileSpacing: number) => set({ tileSpacing }),
        setDebounceTime: (debounceTime) => set({ debounceTime }),
        setBackButton: (backButton: BackButton) => set({ backButton }),
        setDefaultBoardId: (defaultBoardId: string | undefined) =>
          set({ defaultBoardId }),
        importPrefs: (prefs: unknown) => {
          const nextPrefs = {
            ...(prefs as Partial<Omit<PrefsState, "actions">>),
          }
          if (nextPrefs.speechOptions) {
            const speechOptions = {
              ...nextPrefs.speechOptions,
            } as Partial<SpeechOptions> & { language?: string }
            delete speechOptions.language
            if (Platform.OS === "web") speechOptions.engine = "device"
            nextPrefs.speechOptions = speechOptions as SpeechOptions
          }
          nextPrefs.language = parseLanguage(nextPrefs.language)
          if (typeof nextPrefs.isFirstTime !== "boolean")
            delete nextPrefs.isFirstTime
          set(nextPrefs)
          applyLanguage(nextPrefs.language)
        },
        setPreventExit: (preventExit?: PreventExitOption) =>
          set({ preventExit }),
        toggleVocaliseLinkButtons: () =>
          set({ vocaliseLinkButtons: !get().vocaliseLinkButtons }),
        toggleResizeImages: () => set({ resizeImages: !get().resizeImages }),
        setImageFormat: (imageFormat: ImageFormat) => set({ imageFormat }),
        setImageMaxLength: (imageMaxLength: number) => set({ imageMaxLength }),
        setLanguage: (language: string | undefined) => {
          const nextLanguage = parseLanguage(language)
          applyLanguage(nextLanguage)
          set({ language: nextLanguage })
        },
        setIsFirstTime: (isFirstTime: boolean) => set({ isFirstTime }),
      },
    }),
    {
      name: "prefs",
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) =>
        Object.fromEntries(
          Object.entries(state).filter(([key]) => !["actions"].includes(key)),
        ),
      merge: (persisted, current) => {
        const persistedState = (persisted ?? {}) as Partial<PrefsState>
        const persistedSpeechOptions = {
          ...(persistedState.speechOptions ?? {}),
        } as Partial<SpeechOptions> & { language?: string }
        delete persistedSpeechOptions.language
        const speechOptions = {
          ...current.speechOptions,
          ...persistedSpeechOptions,
        }
        return {
          ...current,
          ...persistedState,
          language: parseLanguage(persistedState.language),
          isFirstTime:
            typeof persistedState.isFirstTime === "boolean" ?
              persistedState.isFirstTime
            : current.isFirstTime,
          speechOptions,
          actions: current.actions,
        }
      },
    },
  ),
)

applyLanguage(usePrefsStore.getState().language)

export const useAllPrefs = () => usePrefsStore((s) => s)
export const usePlayOnPress = () => usePrefsStore((s) => s.playOnPress)
export const useMessageWindowLocation = () =>
  usePrefsStore((s) => s.messageWindowLocation)
export const useLabelLocation = () => usePrefsStore((s) => s.labelLocation)
export const useButtonView = () => usePrefsStore((s) => s.buttonView)
export const useSpeechOptions = () => usePrefsStore((s) => s.speechOptions)
export const useClearMessageOnPlay = () =>
  usePrefsStore((s) => s.clearMessageOnPlay)
export const useGoHomeOnPress = () => usePrefsStore((s) => s.goHomeOnPress)
export const useShowShareButton = () => usePrefsStore((s) => s.showShareButton)
export const useShowBackspace = () => usePrefsStore((s) => s.showBackspace)
export const useTileSpacing = () => usePrefsStore((s) => s.tileSpacing)
export const useDebounceTime = () => usePrefsStore((s) => s.debounceTime)
export const useBackButton = () => usePrefsStore((s) => s.backButton)
export const useDefaultBoardId = () => usePrefsStore((s) => s.defaultBoardId)
export const usePreventExit = () => usePrefsStore((s) => s.preventExit)
export const useVocaliseLinkButtons = () =>
  usePrefsStore((s) => s.vocaliseLinkButtons)
export const useResizeImages = () => usePrefsStore((s) => s.resizeImages)
export const useImageFormat = () => usePrefsStore((s) => s.imageFormat)
export const useImageMaxLength = () => usePrefsStore((s) => s.imageMaxLength)
export const useLanguage = () => usePrefsStore((s) => s.language)
export const useIsFirstTime = () => usePrefsStore((s) => s.isFirstTime)
export const usePrefsActions = () => usePrefsStore((s) => s.actions)
