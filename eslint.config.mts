import js from "@eslint/js"
import eslintConfigPrettier from "eslint-config-prettier/flat"
import i18next from "eslint-plugin-i18next"
import { defineConfig } from "eslint/config"
import globals from "globals"
import { createRequire } from "module"
import { configs as tseslintConfigs } from "typescript-eslint"
const require = createRequire(import.meta.url)
const expoConfig = require("eslint-config-expo/flat")

export default defineConfig([
  expoConfig,
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: { globals: globals.browser },
    ignores: ["dist/*"],
  },
  tseslintConfigs.recommended,
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    plugins: { i18next },
    rules: {
      "i18next/no-literal-string": [
        "error",
        {
          mode: "jsx-only",
          "jsx-attributes": {
            include: [
              "title",
              "label",
              "placeholder",
              "description",
              "accessibilityLabel",
              "accessibilityHint",
              "alt",
              "text",
              "message",
              "confirmLabel",
              "cancelLabel",
            ],
          },
        },
      ],
    },
  },
  eslintConfigPrettier,
  {
    settings: {
      react: { version: "19" }, // Avoids auto-detection crash
    },
  },
  {
    ignores: [
      "node_modules/*",
      "dist/*",
      "android/*",
      "ios/*",
      "*.cjs",
      "**/*.cjs",
    ],
  },
])
