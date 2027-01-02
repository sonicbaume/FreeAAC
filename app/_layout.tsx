import InstallServiceWorker from "@/components/InstallServiceWorker"
import { TrueSheetProvider } from "@lodev09/react-native-true-sheet"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useAssets } from "expo-asset"
import { Image } from "expo-image"
import { Stack, useFocusEffect, usePathname, useRouter } from "expo-router"
import Head from "expo-router/head"
import * as SplashScreen from "expo-splash-screen"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { SafeAreaProvider } from "react-native-safe-area-context"
import Toast from "react-native-toast-message"
import { AudioProvider } from "../components/AudioProvider"
import FeedbackFab from "../components/FeedbackFab"
import IntroTour from "../components/IntroTour"
import SettingsButton from "../components/Settings/Button"
import { useBoards } from "../stores/boards"
import {
  useColorModePreference,
  useDefaultBoardId,
  useThemePreference,
} from "../stores/prefs"
import { useColorScheme } from "../utils/colorScheme"
import { getNotoFontStyle } from "../utils/fonts"
import { ICON_SIZE, ThemeContext, themes } from "../utils/theme"
import { toastConfig } from "../utils/toast"
import { useAppFonts } from "../utils/useAppFonts"

export const unstable_settings = {
  initialRouteName: "index",
}

void SplashScreen.preventAutoHideAsync()

const queryClient = new QueryClient()

export default function RootLayout() {
  const { t } = useTranslation()
  const [fontsLoaded, fontError] = useAppFonts()
  const [assets] = useAssets([require("../assets/images/icon-64x64.png")])
  const systemColorScheme = useColorScheme()
  const themePreference = useThemePreference()
  const colorModePreference = useColorModePreference()
  const colorMode = colorModePreference ?? systemColorScheme
  const theme = themes[themePreference][colorMode]
  const router = useRouter()
  const pathname = usePathname()
  const normalisedPath = pathname.replace(/\/+$/, "") || "/"
  const showFeedbackFab = ["/", "/settings", "/templates", "/create"].includes(
    normalisedPath,
  )
  const defaultBoardId = useDefaultBoardId()
  const [firstLaunch, setFirstLaunch] = useState(true)
  const boards = useBoards()

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync()
    }
  }, [fontsLoaded, fontError])

  useFocusEffect(() => {
    const boardExists = boards.some((board) => board.id === defaultBoardId)
    if (firstLaunch && defaultBoardId && boardExists) {
      console.log("redirecting to ", defaultBoardId)
      router.push({
        pathname: "/[boardId]",
        params: { boardId: defaultBoardId },
      })
    }
    setFirstLaunch(false)
  })

  const styles = StyleSheet.create({
    header: {
      backgroundColor: theme.surfaceContainer,
    },
    headerLeft: {
      backgroundColor: theme.surfaceContainer,
      ...Platform.select({
        web: {
          marginLeft: 16,
          marginRight: 12,
        },
        android: {
          marginRight: 12,
        },
      }),
    },
    headerRight: {
      ...Platform.select({
        web: {
          marginRight: 16,
        },
      }),
    },
  })

  if (!fontsLoaded && !fontError) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.background,
        }}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    )
  }

  return (
    <Head.Provider>
      {Platform.OS === "web" && (
        <Head>
          <title>{t("app.name")}</title>
          <meta name="description" content={t("app.description")} />
          <link rel="manifest" href="/manifest.json" />
        </Head>
      )}
      <QueryClientProvider client={queryClient}>
        <ThemeContext value={theme}>
          <SafeAreaProvider>
            <TrueSheetProvider>
              <GestureHandlerRootView>
                <AudioProvider>
                  <Stack
                    screenOptions={{
                      contentStyle: { backgroundColor: theme.surface },
                      headerShown: false,
                      animation: "simple_push",
                      headerBackButtonDisplayMode: "minimal",
                      headerTitleStyle: getNotoFontStyle("600"),
                    }}
                  >
                    <Stack.Screen
                      name="index"
                      options={{
                        headerShown: true,
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                        headerTitle: t("app.name"),
                        headerLeft: () => (
                          <View style={styles.headerLeft}>
                            <Image
                              source={assets?.at(0)}
                              style={{
                                width: ICON_SIZE.xl,
                                height: ICON_SIZE.xl,
                              }}
                            />
                          </View>
                        ),
                        headerRight: () => (
                          <View style={styles.headerRight}>
                            <SettingsButton />
                          </View>
                        ),
                      }}
                    />
                    <Stack.Screen
                      name="[boardId]/[pageId]/index"
                      options={{ headerShown: false }}
                    />
                    <Stack.Screen
                      name="settings"
                      options={{
                        headerShown: true,
                        headerTitle: t("titles.settings"),
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                    <Stack.Screen
                      name="templates"
                      options={{
                        headerShown: true,
                        headerTitle: t("titles.templates"),
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                    <Stack.Screen
                      name="create"
                      options={{
                        headerShown: true,
                        headerTitle: t("titles.createBoard"),
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                    <Stack.Screen
                      name="clone-voice"
                      options={{
                        headerShown: true,
                        headerTitle: t("titles.cloneVoice"),
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                  </Stack>
                </AudioProvider>
                {showFeedbackFab && <FeedbackFab />}
              </GestureHandlerRootView>
            </TrueSheetProvider>
            <IntroTour />
          </SafeAreaProvider>
        </ThemeContext>
      </QueryClientProvider>
      <Toast position="bottom" config={toastConfig} />
      <InstallServiceWorker />
    </Head.Provider>
  )
}
