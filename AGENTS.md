# AGENTS.md

Offline-first AAC app for Android/iOS/web. Expo SDK 57 + Expo Router, React Native 0.86 with react-native-web, React 19, TypeScript strict, Zustand. AGPL-3.0.

OBF/OBL format and file-handling details live in [specs/AGENTS.md](specs/AGENTS.md) — read it before touching board import/export, on-disk layout, or logging.

## Commands

- `corepack enable` once, then `yarn install --immutable` (CI uses that); dev: `yarn web` / `yarn android` / `yarn ios`.
- `yarn lint` and `yarn test` — both run by CI after install; a failure blocks the PR preview and web deploy. `yarn test:watch` runs Jest in watch mode.
- `yarn tsc --noEmit` passes but is not run by CI; it type-checks tests too, so keep them type-clean.
- Tests live in `utils/__tests__/*.test.ts` (Jest + `jest-expo`, config in `jest.config.cjs`). Shared native-module mocks are in `test/jest.setup.ts`; tests touching `utils/file.ts` mock `../io` per file — never hit real OPFS/native FS, pickers, MMKV, or `expo-image`. ESM transform exceptions (`nanoid`, `@willwade/aac-processors`) are in `jest.config.cjs`; extend that list instead of mocking around import errors.
- `utils/__tests__/templates.test.ts` downloads the smallest `.obf` + `.obz` templates (selected from `templates` in `utils/consts.ts`, cached in OS temp under `freeaac-template-cache/`, cached in CI via `actions/cache`) and parses them via `loadBoard`; a `data.free-aac.org` outage fails CI by design. Expansion backlog is in the file header; OBF round-trip tests are deferred.
- `utils/__tests__/obf.test.ts` and `utils/__tests__/obl.test.ts` validate generated `.obf`/`.obz` and `.obl` output via the Rust CLI in `tools/open-board-validator` (`open_board_format =0.2.0`, `open_board_logging =0.1.0`). `test/validator.ts` auto-builds it with `cargo` when missing; CI installs stable Rust and builds it before tests.
- `yarn deploy:web` — static export, copies `dist/index.html` to `404.html`, regenerates the workbox service worker.
- `yarn reset-project` is stale (missing `scripts/reset-project.js`); don't run it.
- Native releases via EAS (see `eas.json`, README): `eas build -p android --profile preview --local`, `eas build --platform all --auto-submit`.

## Architecture

- Expo Router routes in `app/`: `/` board list, `/[boardId]` redirects to the manifest root, `/[boardId]/[pageId]` is the board UI; plus `create`, `settings`, `templates`, `clone-voice`.
- Two storage layers: board metadata (ids, names, page list, edit mode, message window, logs) is in Zustand (`stores/boards.ts`) persisted to MMKV; page content is OBF files on disk managed by `utils/file.ts` and loaded per page. Don't put page grids in the store.
- Platform-split modules: `utils/io.ts` (web OPFS) / `utils/io.native.ts` (expo-file-system), and `utils/tts.ts` (web: device TTS only) / `utils/tts.native.ts` (on-device TTS via `react-native-executorch`). Metro prefers `.native.ts` on native; keep both halves in sync.
- `@willwade/aac-processors` handles OBF/OBZ/other-format import/export, the page model (`AACPage`/`AACTree`), and OBL analytics. Import from its subpaths: `/browser`, `/analytics`, `/metrics`. See [specs/AGENTS.md](specs/AGENTS.md).
- Speech: device voice (`expo-speech`) or on-device Supertonic/Kokoro/Reverb/cloned voice via `react-native-executorch`; playback and audio session live in `components/AudioProvider.tsx`. The resolved app language is also the TTS language.
- UI: use `useTheme()` and the `GAP`/`PADDING`/`FONT_SIZE`/`RADIUS`/`ICON_SIZE`/`MAX_WIDTH` constants from `utils/theme.ts`; app screens use `Button`/`Text` from `components/Styled.tsx`.
- Import alias `@/*` maps to the repo root.
- `metro.config.cjs` enables package exports and forces zustand to its CJS entry (Expo workaround); leave intact.

## Internationalisation (i18n)

- All user-facing strings go through `i18next`/`react-i18next` — never hardcode UI text (ESLint enforces this for `app/` and `components/`). Use `const { t } = useTranslation()` in components/screens and `i18n.t(...)` from `utils/i18n.ts` in non-React modules.
- Translations live in `locales/<locale>/common.json`; supported locales are `en` (fallback), `de`, `es`, `fr`, `it`, `pl`, `pt`. Keep all locale files at key parity with `locales/en/common.json`. To add a locale: add `locales/<code>/common.json`, import/register it in `resources` in `utils/i18n.ts`, and add `{ code, label }` to `supportedLanguages`.
- `utils/i18n.ts` creates the i18next instance with `initAsync: false`, `fallbackLng: "en"`, `defaultNS: "common"`, namespaces `common` + `clone-scripts`, and resolves the device language via `expo-localization` (`getDeviceLanguage()`); tests mock `expo-localization` in `test/jest.setup.ts`.
- The app language override is the `language` pref in `stores/prefs.ts` (`useLanguage`, `setLanguage`, `undefined` = system default). `setLanguage` and `importPrefs` call `applyLanguage()` to keep `i18n` in sync; don't add separate language state or a separate TTS language picker — the resolved app language (`language ?? getDeviceLanguage()`) is also the TTS language.
- Voice clone scripts use the `clone-scripts` namespace in `locales/<locale>/clone-scripts.json` (`{ "scripts": ["..."] }`), loaded through `i18n.t("scripts", { ns: "clone-scripts", lng: language, returnObjects: true })` in `utils/voiceCloneScripts.ts`; script IDs are synthesized from language/index.
- Keep Kokoro voice names unlocalized (metadata in `utils/ttsLabels.ts`); localized Reverb/Supertonic voice names come from `tts.voices`/`tts.voiceGender` and must be resolved dynamically (see `getModelVoices` in `utils/ttsModels.ts`), not cached at module load.
- Don't import `utils/ttsModels.ts` (which imports `react-native-executorch`) from web-reachable modules; use the platform-split `utils/tts.ts`/`utils/tts.native.ts` exports instead. On web only device/System TTS is shown.

## Documentation

- Help-centre articles live in `docs/<category>/<slug>.md` with metadata in `docs/manifest.json` (Quackback category/article IDs, slugs, titles, descriptions, URLs). The markdown files contain article content only (no H1); internal links use absolute Quackback URLs.
- `docs/` is synced with the Quackback help centre at `support.free-aac.org`. Edit the markdown and manifest, then push changes through the Quackback MCP tools (create/update and publish articles) and store any returned IDs/URLs in the manifest. If an article is edited directly in Quackback, pull it back into `docs/` before re-uploading so edits are not lost.
- `docs/legal/privacy-policy.md` mirrors the existing Quackback Privacy Policy article; pull it from Quackback before changing it.

## Gotchas

- Generated/gitignored, do not edit or commit: `android/`, `ios/`, `.expo/` (including typed-route types in `.expo/types/router.d.ts`), `dist/`, `expo-env.d.ts`. Root `.apk`/`.zip` files are local artifacts.
- `app.json` enables `reactCompiler` and `typedRoutes`; route strings are type-checked against generated types while the dev server runs.
- Web-only APIs (OPFS, `window`) belong only in `utils/io.ts`; shared code must go through the `.native.ts` twins.
- Formatting: Prettier `semi: false` + `experimentalTernaries`; ESLint ignores `dist/`, `android/`, `ios/`, `*.cjs`. VSCode runs fixAll/organizeImports on save.
- CI: reusable `test.yml` runs lint/tests and is called first by the deploy workflows. Push to `main`/`deploy-web` deploys web to GitHub Pages (`deploy-web.yml`); every PR builds the web export, moves `dist/assets/node_modules` to `dist/assets/packages` (`scripts/move-dist-assets.mjs`, because Wrangler excludes `**/node_modules` paths from Pages uploads), and publishes a Cloudflare Pages preview at `https://pr-<number>.freeaac.pages.dev` with a sticky comment, deleted on close (`preview-web.yml`, needs `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` secrets). Android build/submit is manual `workflow_dispatch` in `deploy-android.yml` and also runs `test.yml` first.
