import InstallServiceWorker from "@/components/InstallServiceWorker"
import { TrueSheetProvider } from "@lodev09/react-native-true-sheet"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useAssets } from "expo-asset"
import { Image } from "expo-image"
import { Stack, useFocusEffect, usePathname, useRouter } from "expo-router"
import Head from "expo-router/head"
import { useState } from "react"
import { Platform, StyleSheet, View } from "react-native"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { SafeAreaProvider } from "react-native-safe-area-context"
import Toast from "react-native-toast-message"
import { AudioProvider } from "../components/AudioProvider"
import FeedbackFab from "../components/FeedbackFab"
import SettingsButton from "../components/Settings/Button"
import { useBoards } from "../stores/boards"
import { useDefaultBoardId } from "../stores/prefs"
import { useColorScheme } from "../utils/colorScheme"
import { appDescription, appName } from "../utils/consts"
import { ICON_SIZE, ThemeContext, themes } from "../utils/theme"

export const unstable_settings = {
  initialRouteName: "index",
}

export default function RootLayout() {
  const [assets] = useAssets([require("../assets/images/icon-64x64.png")])
  const queryClient = new QueryClient()
  const themeId = useColorScheme()
  const theme = themes[themeId]
  const router = useRouter()
  const pathname = usePathname()
  const normalisedPath = pathname.replace(/\/+$/, "") || "/"
  const showFeedbackFab = ["/", "/settings", "/templates", "/create"].includes(
    normalisedPath,
  )
  const defaultBoardId = useDefaultBoardId()
  const [firstLaunch, setFirstLaunch] = useState(true)
  const boards = useBoards()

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

  return (
    <Head.Provider>
      {Platform.OS === "web" && (
        <Head>
          <title>{appName}</title>
          <meta name="description" content={appDescription} />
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
                    }}
                  >
                    <Stack.Screen
                      name="index"
                      options={{
                        headerShown: true,
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                        headerTitle: "FreeAAC",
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
                        headerTitle: "Settings",
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                    <Stack.Screen
                      name="templates"
                      options={{
                        headerShown: true,
                        headerTitle: "Templates",
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                    <Stack.Screen
                      name="privacy"
                      options={{
                        headerShown: true,
                        headerTitle: "Privacy policy",
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                    <Stack.Screen
                      name="create"
                      options={{
                        headerShown: true,
                        headerTitle: "Create board",
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                    <Stack.Screen
                      name="clone-voice"
                      options={{
                        headerShown: true,
                        headerTitle: "Clone voice",
                        headerStyle: styles.header,
                        headerTintColor: theme.onSurface,
                      }}
                    />
                  </Stack>
                </AudioProvider>
                {showFeedbackFab && <FeedbackFab />}
              </GestureHandlerRootView>
            </TrueSheetProvider>
          </SafeAreaProvider>
        </ThemeContext>
      </QueryClientProvider>
      <Toast position="bottom" />
      <InstallServiceWorker />
    </Head.Provider>
  )
}
