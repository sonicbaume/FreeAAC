# Plan: Add automated testing

## Context

- The app has **no test suite**: `package.json` scripts are only `start`/`web`/`android`/`ios`/`lint`/`deploy:web`/`buildSW`; no `jest`/`vitest`/`jest-expo`/`@testing-library` in dependencies (only transitive `jest-*` utilities). `AGENTS.md` explicitly says: "`yarn lint` — the only automated check … do not invent `yarn test`", and "`yarn tsc --noEmit` passes but is not run by CI".
- Goal: after any change, there is a single command (`yarn test`) that verifies the app still works — prioritising the areas most likely to silently break: board generation, OBF import/export & on-disk layout, log parsing, and pure utilities.
- CI today: `deploy-web.yml` and `preview-web.yml` run `yarn install --immutable` → `yarn lint` → web export. A test step would slot in after lint.
- Environment constraints discovered:
  - Expo SDK 57, React Native 0.86, React 19, TS strict, Yarn 4 (`corepack enable`, `yarn install --immutable`).
  - Platform-split modules (`utils/io.ts` OPFS web / `utils/io.native.ts` expo-file-system; `utils/tts.ts` / `utils/tts.native.ts`) — tests must mock `./io` (and `expo-file-system` `Paths`, `expo-image`, `expo-document-picker`, `expo-image-picker`, `expo/fetch`, `react-native-mmkv`) rather than hit real OPFS/native FS.
  - `utils/file.ts` imports all of the above at module load, plus `@willwade/aac-processors/browser`; `utils/cache.ts` imports `expo-image`. Pure-function tests therefore need module mocks set up before import.
  - Import alias `@/*` → repo root (tsconfig `paths`); Metro config forces zustand CJS entry — test config must mirror alias/zustand handling or tests will fail to resolve.
  - `tsconfig.json` includes `**/*.ts(x)` — test files will be type-checked by `yarn tsc --noEmit` unless excluded; decide whether tests should be type-checked.

## Decisions made

- **Scope (first tranche): pure utils only** — `utils/boards.ts`, `utils/logging.ts`, the pure helpers in `utils/file.ts`, `utils/debounce.ts`, `utils/uuid.ts`. Stores, components, and E2E are deferred follow-ups, not this change (see Deferred section).
- **Runner: Jest + `jest-expo`** (Expo-canonical for SDK 57), so RN/TS transforms, the `@/*` alias, `.native.ts` resolution, and zustand's CJS entry behave as in Metro. No React Native Testing Library in this tranche (no component tests).
- **CI gating: tests must pass** — `yarn test` runs after `yarn lint` and fails the PR preview workflow and the web deploy workflow.
- **Fixtures: download real templates at test time** from `data.free-aac.org` (the `templates` URLs in `utils/consts.ts`), rather than committing binaries. Applied sparingly: a smoke/parse test over exactly the smallest `.obf` + smallest `.obz` (see Steps), because downloading all 15 templates (~600 MB total, largest 70 MB) in a gating CI job would be slow and flaky. Full OBF round-trip tests are deferred, and the smoke test will be expanded to more templates later — the expansion backlog is listed in [Template expansion backlog](#template-expansion-backlog) below and must be copied into a header comment in `templates.test.ts` during implementation so it survives outside this plan.

## Approach

Phased: (1) Jest/`jest-expo` config + global mocks harness, (2) pure-utils unit tests, (3) downloaded-template parse smoke test over the smallest `.obf` + smallest `.obz` only, (4) CI wiring + docs. Mock at the module boundaries (`utils/io`, `expo-file-system`, `expo-image`, pickers, MMKV) so tests run in Node under `jest-expo` without OPFS, a device, or native modules.

## Files to modify (anticipated)

- `package.json` / `yarn.lock` — add test deps + `"test"` (and maybe `"test:watch"`) scripts.
- New: `jest.config.js` — `jest-expo` preset, `@/*` alias mapping, setup files.
- New: `jest.setup.*` / `test/setup.*` — global mocks for `expo-file-system`, `expo-image`, `expo-document-picker`, `expo-image-picker`, `react-native-mmkv`, `expo/fetch` (only what the pure-utils import graph pulls in).
- New tests: `utils/__tests__/boards.test.ts`, `file.test.ts`, `logging.test.ts`, `debounce.test.ts`, `templates.test.ts` (smoke).
- No committed board fixtures: real templates are downloaded at test time and cached outside the repo (see Steps). Possibly a `.cache/` entry added to `.gitignore`.
- `.github/workflows/preview-web.yml`, `.github/workflows/deploy-web.yml` — add required `yarn test` step after lint.
- `AGENTS.md` — replace "do not invent `yarn test`" guidance; document test command/conventions.
- Possibly `eslint.config.mts` — ignore/coverage dirs; `tsconfig.json` — include/exclude test files (TBD).

## Reuse (existing code under test / helpers to build on)

- `utils/boards.ts` — `generateNewBoard`/`generateNewPage`/`generateNewButton`/`getHomePageId`: pure except `nanoid`/`uuid()`; ideal first tests (grid shape, default page naming, home-page fallback + throw, `SPEAK_TEXT` default semantic action).
- `utils/file.ts` — pure helpers `getFileExt`, `getFileType` (throws on unknown ext), `stripObfExt`, `obfPathsMatch` (Phase 1); the `fileAdapter` + `ObfProcessor`/`getProcessor` paths (`loadBoard` for the smoke test now; `saveBoard`/`loadPage`/manifest round-trip deferred, needing `./io` mocked to an in-memory FS).
- `utils/logging.ts` — `parseLogEvent`/`parseLogContent`: intent/category/type maps per `LogType`, `:auto_home` action, http-only `imageUrl`, sentence/button content; pure, only imports library types/enums.
- `utils/debounce.ts` — `handleDebounce` timing branches (needs fake timers / mocked `Date.now`, `RefObject` stub); `utils/uuid.ts` — generated-id format/uniqueness (property-style assertions, no snapshot).
- `stores/boards.ts` — zustand actions (`addBoard`, `clearMessageButtons`, logging via `parseLogEvent`); testable if `react-native-mmkv` storage (`stores/middleware.ts` `zustandStorage`) is mocked.
- Real template URLs/sizes already catalogued in `utils/consts.ts` (`templates`) — the smoke test reads URLs/sizes from there instead of duplicating them. (Spec examples in `specs/open-board-format.md` would seed synthetic fixtures for the deferred round-trip phase if ever needed.)
- Existing CI pattern to extend: `yarn lint` step in `.github/workflows/preview-web.yml` / `deploy-web.yml`.

## Steps

- [x] Add `jest`, `jest-expo` (versions matching Expo SDK 57) and `@types/jest` as devDependencies; add `jest.config.js` (`preset: 'jest-expo'`, `@/*` moduleNameMapper mirroring tsconfig, testMatch for `__tests__/*.test.ts(x)`) and `"test": "jest"` (+ optionally `"test:watch": "jest --watch"`) scripts. Commit updated `yarn.lock` so `yarn install --immutable` passes.
- [x] Add setup/global mocks (only what the pure-utils import graph pulls in): `expo-file-system` (`Paths.join/dirname/basename`), `expo-image` (`Image.prefetch` no-op — hit via `utils/cache.ts` `preloadTreeImages`), `expo-document-picker`, `expo-image-picker`, `expo/fetch`, `react-native-mmkv` (`createMMKV` stub — pulled in transitively via `stores/boards.ts` → `stores/middleware.ts` from type-only-looking imports in `utils/boards.ts`/`utils/file.ts` if not elided), and `./io` itself. Prefer `jest.mock` per test file for `./io`; global mocks only for native modules.
- [x] Pure-utils unit tests:
  - `utils/__tests__/boards.test.ts` — `generateNewBoard` (one page, `path === '<id>.obf'`, `defaultHomePageId`), `generateNewPage` (grid dims, `Page N` naming), `generateNewButton` (` `${pageId}::…` ` id, `SPEAK_TEXT`), `getHomePageId` (explicit default, first-page fallback, throws on missing default).
  - `utils/__tests__/logging.test.ts` — `parseLogEvent` intent/category/type for every `LogType`, `parseLogContent` per type, `:auto_home` action only when `goHomeOnPress`, `imageUrl` only for http(s) image.
  - `utils/__tests__/file.test.ts` — `getFileExt` (case/no-ext), `getFileType` (each ext → mime/UTI, throws on unknown), `stripObfExt`/`obfPathsMatch` (case-insensitive, only trailing ext).
  - `utils/__tests__/debounce.test.ts` — `handleDebounce` runs and updates ref, suppresses within window (fake `/` mocked `Date.now`), undefined time always runs. Plus `uuid` uniqueness/length/charset in the same file or its own.
- [x] Template-download smoke test (`utils/__tests__/templates.test.ts`, the only non-unit test in this tranche): download **only** the smallest `.obf` (Project Core, ~0.7 MB) and smallest `.obz` (Quick Core 24, ~9.5 MB) from `templates` in `utils/consts.ts` — selecting them programmatically as `minBy(ext)` from the consts (not hard-coded URLs) so the test stays correct if the catalogue changes — cache bytes under an OS temp/`node_modules/.cache` dir keyed by filename+`size` (gitignored, reused across local runs; consider `actions/cache` in CI), with a generous per-test timeout and one retry. Parse with `loadBoard(bytes, ext)` (mocking `./io`/`expo-image` for `preloadTreeImages`) and assert: >0 pages, root/home page resolves via `getHomePageId`, every page has a grid, no page/button ids empty. Add a header comment in the test file listing the remaining templates from the expansion backlog below (name, ext, size) as candidates for later expansion. _Risk, accepted by CI-gating decision:_ a `data.free-aac.org` outage fails CI — mitigate with cache + retry + subset-only downloads, and note it in AGENTS.md.
- [x] Wire CI: add a `yarn test` step after `yarn lint` in `.github/workflows/preview-web.yml` (before web build) and `.github/workflows/deploy-web.yml`; optionally cache the downloaded-template cache dir. Keep it a required (non-`continue-on-error`) step per the gating decision.
- [x] Update `AGENTS.md` Commands: replace "no test suite / do not invent `yarn test`" with the test command, where tests live, mock conventions, and the template-download caveat. Decide and document whether `yarn tsc --noEmit` type-checks tests (default tsconfig includes them — simplest: keep included and make tests type-clean).
- [x] Run `yarn test`, `yarn lint`, `yarn tsc --noEmit` locally; fix config/resolver issues (alias, zustand CJS, `.native.ts` twin resolution picking the mocked `./io`).

## Deferred (explicitly out of this tranche)

- OBF round-trip integration (`saveBoard`→in-memory FS→`loadPage`/`loadBoard`, manifest shape, `embedData`, `load_board` mapping) — reuse the downloaded-template cache when scheduled.
- Expanding the smoke test beyond the smallest `.obf` + `.obz` to the templates in the backlog below (in size order, so CI download cost grows gradually).
- `stores/boards.ts` / `stores/prefs.ts` action tests (MMKV already mocked for transitive imports).
- Component tests (React Native Testing Library) and E2E (Maestro/Detox).

## Verification

- `yarn test` green locally from a clean `yarn install --immutable`.
- Mutation sanity check: deliberately break one covered behaviour (e.g. `stripObfExt` or `getHomePageId` fallback) and confirm a test fails; revert.
- `yarn lint` and `yarn tsc --noEmit` still pass, with tests type-checked (included by default tsconfig) and lint-clean.
- CI: PR and deploy runs show the new test step passing before the web build; a deliberately broken pure util (see mutation check) fails the job.
- Smoke test catches template/library regressions: e.g. a broken `loadBoard` processor dispatch or a moved template URL fails `templates.test.ts` (and is the accepted network dependency of the gating decision).

## Template expansion backlog

All `templates` from `utils/consts.ts` (15 boards), in suggested expansion order (ascending size). The first two are in the smoke test now; the rest are for later expansion of the smoke test / deferred round-trip tests. Sizes as catalogued in consts at time of writing — re-check against consts (the entry point for URLs) when expanding.

| # | Template | File | Size (MB) | In first tranche? |
|---|----------|------|-----------|-------------------|
| 1 | Project Core | `project-core.obf` | 0.7 | Yes — smallest `.obf` |
| 2 | Quick Core 24 | `quick-core-24.obz` | 9.5 | Yes — smallest `.obz` |
| 3 | CommuniKate 12 | `communikate-12.obz` | 13.0 | No — backlog |
| 4 | CommuniKate 20 | `communikate-20.obz` | 13.5 | No — backlog |
| 5 | Quick Core 60 | `quick-core-60.obz` | 34.9 | No — backlog |
| 6 | Quick Core 40 | `quick-core-40.obz` | 35.4 | No — backlog |
| 7 | Sequoia 15 | `sequoia-15.obz` | 37.3 | No — backlog |
| 8 | Vocal Flair 40 | `vocal-flair-40.obz` | 45.7 | No — backlog |
| 9 | Vocal Flair 24 | `vocal-flair-24.obz` | 47.8 | No — backlog |
| 10 | Vocal Flair 60 | `vocal-flair-60.obz` | 49.7 | No — backlog |
| 11 | Vocal Flair 112 | `vocal-flair-112.obz` | 56.8 | No — backlog |
| 12 | Vocal Flair 84 with Keyboard | `vocal-flair-84-with-keyboard.obz` | 56.9 | No — backlog |
| 13 | Vocal Flair 84 | `vocal-flair-84.obz` | 57.3 | No — backlog |
| 14 | Quick Core 84 | `quick-core-84.obz` | 70.3 | No — backlog |
| 15 | Quick Core 112 | `quick-core-112.obz` | 70.4 | No — backlog |

## Resolved questions (plan review, round 1)

1. Pure-utils-only tranche + downloaded-template smoke test, round-trip deferred — **confirmed**. Smoke test covers the smallest `.obf` + smallest `.obz` for now and will be expanded later using the backlog above.
2. Smoke-test subset — **smallest `.obf` (Project Core) and smallest `.obz` (Quick Core 24)**, selected programmatically from `templates` in `utils/consts.ts`.
`