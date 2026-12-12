# AGENTS.md

Offline-first AAC app for Android/iOS/web. Expo SDK 55 + Expo Router, React Native 0.83 with react-native-web, React 19, TypeScript strict, Zustand. AGPL-3.0.

## Commands

- `corepack enable` once, then `yarn install --immutable` (CI uses that); dev: `yarn web` / `yarn android` / `yarn ios`.
- `yarn lint` and `yarn test` — both run by web CI after install; a failing lint or test blocks the PR preview and the web deploy. `yarn test:watch` runs Jest in watch mode.
- Tests live in `utils/__tests__/*.test.ts` (Jest + `jest-expo`, config in `jest.config.cjs`); shared native-module mocks are in `test/jest.setup.ts`, and tests touching `utils/file.ts` mock `../io` per file — don't hit real OPFS/native FS, pickers, MMKV, or `expo-image` in tests. Transform exceptions for ESM deps (`nanoid`, `@willwade/aac-processors`) are in `jest.config.cjs`; extend that list instead of mocking around import errors.
- `utils/__tests__/templates.test.ts` downloads the smallest `.obf` + `.obz` templates (selected programmatically from `templates` in `utils/consts.ts`, cached in the OS temp dir under `freeaac-template-cache/`, cached in CI via `actions/cache`) and parses them via `loadBoard` — so a `data.free-aac.org` outage fails CI by design; the expansion backlog for more templates is in that file's header comment. Round-trip OBF tests are deferred.
- `yarn tsc --noEmit` passes but is not run by CI; it does type-check the test files (default tsconfig includes them), so keep tests type-clean.
- `yarn deploy:web` — static export, copies `dist/index.html` to `404.html`, regenerates the workbox service worker.
- `yarn reset-project` is stale (missing `scripts/reset-project.js`); don't run it.
- Native releases via EAS (see `eas.json`, README): `eas build -p android --profile preview --local`, `eas build --platform all --auto-submit`.

## Architecture

- Expo Router routes in `app/`: `/` board list, `/[boardId]` redirects to the manifest root, `/[boardId]/[pageId]` is the board UI; plus `create`, `settings`, `templates`, `privacy`.
- Two storage layers: board metadata (ids, names, page list, edit mode, message window, logs) is in Zustand (`stores/boards.ts`) persisted to MMKV; page content is OBF files on disk managed by `utils/file.ts` and loaded per page. Don't put page grids in the store. See Open Board Format below.
- Platform-split modules: `utils/io.ts` (web OPFS) / `utils/io.native.ts` (expo-file-system), and `utils/tts.ts` (web no-op) / `utils/tts.native.ts` (Kokoro via react-native-executorch). Metro prefers `.native.ts` on native; keep both halves in sync.
- `@willwade/aac-processors` handles OBF/OBZ/other-format import/export, the page model (`AACPage`/`AACTree`), and OBL analytics. Import from its subpaths: `/browser`, `/analytics`, `/metrics`. See Open Board Format below.
- Speech: device voice (`expo-speech`) or on-device Kokoro; playback and audio session live in `components/AudioController.tsx`.
- UI: use `useTheme()` and the `GAP`/`PADDING`/`FONT_SIZE`/`RADIUS`/`ICON_SIZE`/`MAX_WIDTH` constants from `utils/theme.ts`; app screens use `Button`/`Text` from `components/Styled.tsx`.
- Import alias `@/*` maps to the repo root.
- `metro.config.cjs` enables package exports and forces zustand to its CJS entry (Expo workaround); leave intact.

## Open Board Format (OBF/OBZ)

- Canonical spec vendored at `specs/open-board-format.md` (format `open-board-0.1`); read it before changing import/export/on-disk layout, and don't hand-roll OBF parsing/serialization — go through `@willwade/aac-processors` via `utils/file.ts`.
- `.obf` is a single board as JSON: `format`, string `id`, `locale`, `url`, `name`, `description_html`, `buttons[]`, `images[]`, `sounds[]`, and `grid {rows, columns, order}` where `order` is rows of button ids or `null` holes. IDs are strings in the spec (numeric in some wild files — the library casts to string) and need only be unique within the file/package, not globally.
- `.obz` is a zip of one or more `.obf` files; multi-board packages require a root `manifest.json` with `format`, `root` (path of the primary board), and `paths {boards, images, sounds}` id→path maps. The app's stored boards are the same thing unpacked as a directory (see on-disk layout below).
- Resources and links: buttons reference images/sounds by `image_id`/`sound_id`; an image/sound entry can carry `data` (data URI), `path` (file inside the `.obz`), `url` (boards/resources may also have a `data_url` API endpoint), or `symbol {set, filename}` for proprietary/licensed symbol sets — precedence `data` > `path` > `url` > `symbol`. Page-to-page links are `load_board` on a button: `path` inside the `.obz`, or external `id`/`name`/`url`/`data_url`.
- Button semantics in the spec: `label` (spoken when no `vocalization`), `vocalization` overriding the label for speech, `background_color`/`border_color` (`rgb()`/`rgba()`), optional absolute positioning (`left`/`top`/`width`/`height` as 0–1 fractions, but `grid` should still be present), and `action`/`actions[]`: `+foo` spelling append, `:space`/`:home`/`:speak`/`:clear`/`:backspace`, custom `:ext_…`; non-standard fields take an `ext_` prefix (ideally `ext_<app>_…`). Boards/images/sounds may carry `license` metadata, and a board may carry per-locale `strings` for label/vocalization translation.
- Library/internal model: `@willwade/aac-processors` (currently `^0.4.0`) — `ObfProcessor`/`getProcessor` and `AACPage`/`AACTree`/`AACButton`/`AACSemanticIntent` from `/browser`, OBL from `/analytics` + `/metrics`. The app's plain-data mirrors are `BoardTree`/`BoardPage`/`BoardButton`/`TileImage` in `utils/types.ts` (`DataOnly<>` strips methods); `utils/file.ts` rehydrates `AACPage`/`AACTree` before saving. Parse OBF JSON directly only for the manifest (local `ObfManifest` type in `utils/file.ts`).
- Adapters: the library's `FileAdapter` is the `fileAdapter` object in `utils/file.ts` — `readBinaryFromInput`/`readTextFromInput`/`writeBinaryToPath`/`writeTextToPath`, plus `pathExists`/`isDirectory`/`getFileSize`/`mkDir`/`listDir`/`removePath`/`mkTempDir` delegated to `utils/io.ts` (web OPFS) / `utils/io.native.ts` (expo-file-system), and `join`/`dirname`/`basename` via `Paths` from `expo-file-system`. Changing a primitive means updating both `io` twins and this adapter; web-only APIs stay in `io.ts` only.
- Entry points in `utils/file.ts`: `loadBoard(input, ext)` via `getProcessor('.<ext>', {fileAdapter})` (dispatches `.obf`/`.obz` and other library formats by extension, from picker/URL bytes); `loadPage` loads one page via `ObfProcessor` from `` `${boardId}/${path}` ``; `saveBoard`/`saveBoardPage` write via `ObfProcessor.saveFromTree(tree, id, true)` with images embedded (`embedData`); `exportBoard(id, name, ext)` saves then `saveFileAs` (UI exports `.obz`).
- On-disk layout: a stored board is an unpacked `.obz` directory, `<boardId>/manifest.json` + `<pageId>.obf` per page. Library output is suffix-driven: `.obf` ⇒ single root-page JSON, `.obz`/`.zip` ⇒ zip, anything else ⇒ directory. `manifest.root`/`manifest.paths.boards` drive the store's `PageItem.path`/root page (`loadManifest`/`saveManifest`/`saveRootPageId`); images are embedded as data URIs, so `manifest.paths.images`/`sounds` are empty.
- Model mapping to know: `load_board.path` ↔ `AACSemanticIntent.NAVIGATE_TO` (`semanticAction.targetId`/`targetPageId`, `.obf` suffix stripped — see `stripObfExt`/`obfPathsMatch`), `vocalization` ↔ `button.message`/`semanticAction.text`, colors ↔ `style.{backgroundColor,borderColor}`, `hidden` ↔ `visibility`. Spec `action` strings and other button fields (`ext_*`, absolute position, …) are not preserved by `ObfProcessor` 0.4.0's button export — check the library before assuming round-trip fidelity, and prefer internal `semanticAction` over raw OBF fields in UI code.

## Gotchas

- Generated/gitignored, do not edit or commit: `android/`, `ios/`, `.expo/` (including typed-route types in `.expo/types/router.d.ts`), `dist/`, `expo-env.d.ts`. Root `.apk`/`.zip` files are local artifacts.
- `app.json` enables `reactCompiler` and `typedRoutes`; route strings are type-checked against generated types while the dev server runs.
- Web-only APIs (OPFS, `window`) belong only in `utils/io.ts`; shared code must go through the `.native.ts` twins.
- Formatting: Prettier `semi: false` + `experimentalTernaries`; ESLint ignores `dist/`, `android/`, `ios/`, `*.cjs`. VSCode runs fixAll/organizeImports on save.
- CI: push to `main`/`deploy-web` lints, tests, and deploys web to GitHub Pages (`deploy-web.yml`); every PR lints, tests, builds the web export, and publishes a Cloudflare Pages preview at `https://pr-<number>.freeaac.pages.dev` with a sticky comment, deleted on close (`preview-web.yml`, needs `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` secrets). Android build/submit is manual `workflow_dispatch` in `deploy-android.yml`.
