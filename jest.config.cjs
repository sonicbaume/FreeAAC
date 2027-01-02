const path = require("path")

/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  setupFiles: [path.join(__dirname, "test/jest.setup.ts")],
  moduleNameMapper: {
    "^@/(.*)$": path.join(__dirname, "$1"),
  },
  // Portal-linked packages resolve modules from their real path, so keep
  // the app node_modules as a fallback.
  moduleDirectories: ["node_modules", path.join(__dirname, "node_modules")],
  testMatch: ["**/__tests__/**/*.test.ts?(x)"],
  // jest-expo's default list plus the ESM-only packages this app imports
  transformIgnorePatterns: [
    "/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|nanoid|@willwade/aac-processors))",
    "/node_modules/react-native-reanimated/plugin/",
    "/node_modules/@react-native/babel-preset/",
  ],
}
