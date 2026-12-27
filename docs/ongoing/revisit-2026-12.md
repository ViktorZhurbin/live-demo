# Repo revisit

Written 2026-12-26 at `33aa013`. Delete this file when every phase is checked off.

## How to run a session

Prompt: `Read docs/ongoing/revisit-2026-12.md and do the next unchecked phase.`

1. Do one phase per session. Each phase ends at its **Done when** line.
2. Before you stop, check off the finished items. Write what the next session
   needs under **Handoff**, and delete handoff lines that are no longer needed.
3. Move durable facts to their permanent home (ADR, `CLAUDE.md`, docblock,
   `CHANGELOG.md`).
4. Leave the changes uncommitted for review, unless the user says otherwise.
5. If `git status` is not clean at the start, ask the user before you edit.

The machine has 4 GB of RAM: run install, build, unit tests and e2e one at a time.

## Decisions

| Question                | Decision                                                       | Status  |
| ----------------------- | -------------------------------------------------------------- | ------- |
| Package manager         | Stay on pnpm, upgrade 11.16 → 12                               | done    |
| `pre-push` hook         | Library build, typecheck, unit tests, knip. CI runs e2e        | decided |
| `.codegraph/.gitignore` | Keep it tracked                                                | decided |
| Node version            | 22 → 24, closer than 26 to the versions plugin users run       | done    |
| Old-version docs        | Remove v1/v2 install help and the v2.0.6 payload columns       | done    |
| Historical records      | Keep `CHANGELOG.md`, ADRs and `docs/explorations/` as they are | decided |
| Rspress peer range      | Keep `>=2.0.0`, tested on 2.0.0 and 2.2.1                      | done    |

Reason for pnpm: scripts, CI, the lockfile, `workspace:*` and the release
procedure all use it. A switch edits all of these and fixes no known problem.

## Phases

### [x] 1. Baseline and pnpm

- [x] Run `pnpm install --frozen-lockfile`, then `pnpm verify` on the untouched
      tree. Record the result in Handoff. The last CI run on `main` passed on
      2026-08-09.
- [x] Upgrade `packageManager` to the latest pnpm 12. It rejects unknown keys in
      `pnpm-workspace.yaml`.
- [x] Remove the `@rspress/*@2.0.18` entries from `minimumReleaseAgeExclude`.
      Check that each `allowBuilds` and `peerDependencyRules` entry is still needed.
- [x] Use one Node version source: CI hardcodes `22`, `.node-version` has `22.23.1`.
- [x] Remove leftovers: empty `TODO.md`, `publishConfig` in the private root
      `package.json`. Ask about the tracked `.codegraph/.gitignore`.
- [x] Decide whether `pre-push` must run the full `verify`, e2e included. CI runs
      the same checks.

**Done when:** `pnpm verify` passes on pnpm 12 with no dependency version changes
other than pnpm.

### [x] 2. Dependencies

Run `pnpm verify` after each group, so that a failure points to one group.

- [x] Node 22.23.1 → 24.24.0 in `.node-version`, and `@types/node` `^22` → `^24`.
      Install 24.24.0 in fnm first. Support for Node 22 ends on 2027-04-30.
- [x] Minor and patch updates, React included.
- [x] `@rspress/core` 2.0.18 → 2.2.x in both packages. Then remove `llms: true` and
      `route.cleanUrls: true` from `website/rspress.config.ts` if they equal the
      new defaults. Compare the built `guide/getStarted.md` with the deployed one:
      it must still contain the demo source.
- [x] `oxc-parser` and `@oxc-project/types` together, 0.140 → 0.164. Read "The
      second contract" in `packages/rspress/CLAUDE.md` first.
- [x] `tsdown` and `@tsdown/css` together, 0.22 → 0.23. Compare the `dist/` file
      list and the `exports` map before and after.
- [x] `vitest` and `@vitest/coverage-v8` 4 → 5.
- [x] `knip` 5 → 6. Update the `$schema` URL in `knip.jsonc`.
- [x] `typescript` 6 → 7.
- [x] `oxlint`, `oxfmt`. Keep formatting-only changes in their own commit.
- [x] `three` and the `@react-three/*` packages (website only).

**Done when:** `pnpm check:all` passes, and `pnpm outdated -r` lists only
packages with a reason recorded in Handoff.

### [x] 3. Docs

- [x] `packages/rspress/README.md`: one install command, one `defineConfig`
      import, no v2.0.6 columns, no "a fifth of v2.0.6's". Call the plugin by its
      name in place of "v3".
- [x] `website/docs/guide/getStarted.mdx`: remove the "Still on Rspress v1?" tip.
- [x] `packages/rspress/RELEASING.md`: remove "Legacy major-version installs".
- [x] Root `CLAUDE.md`: update the download count (61 in the week 2026-12-19 to
      2026-12-25).
- [x] Move `docs/decisions/0006-extras--trinspiler-research.md` to
      `docs/explorations/transpiler-research.md`: it is research, not a decision. ADR 0002 has three
      references to it.

**Done when:** `rg -i 'rspress v1|rspress@[12]\b|v2\.0\.6' README.md website/docs packages/rspress/README.md packages/rspress/RELEASING.md`
returns nothing, and `pnpm build:web` passes.

### [x] 4. Upstream decisions

- [x] Release notes 2.0.19–2.0.23 and 2.1.1–2.1.6: one relevant change, #3532
      (playground hot updates). The same bug was in this plugin, see below.
- [x] Peer range: keep `>=2.0.0`. Tested on 2.0.0 and 2.2.1.
- [x] `filename="..."` on a `live` fence: it has no effect. Parked under
      "Per-block meta options" in `.open-questions.md`.
- [x] Dev-mode edits to a mounted demo: they did not reach it. Fixed in
      `LiveDemoProvider.tsx`.
- [x] `.open-questions.md` against Rspress 2.2:
  - `resolve.alias`: works with no plugin code. Documented in `customization.mdx`.
  - Logger: dropped. It would change one `console.warn`.
  - `rp-not-doc`: dropped. Core's prose rules select elements such as `p`, `h1`
    and `table`, which the toolbar, tabs and editor do not use. A demo author can
    put the class on their own root element.
  - Recompile on an imported file's change: a loader fixes it. See phase 6.
  - CDN externals, `previewLanguages`, CSS Modules, per-block meta: still parked.
    Nothing in 2.2 changes them.
- [x] `EditorOptions`: exported.

**Done when:** every item has a recorded decision.

### [x] 5. Audit (findings only)

- [x] Run `/audit packages/rspress`. Write findings to `packages/rspress/AUDIT.md`.
      Make no source changes in this session.
- [x] The user marks which findings to fix, and answers D1 and D2: fix all but the
      docblock item in F25, D1 yes, D2 no.
- [x] Give a verdict (keep, inline, replace) for each runtime dependency below.
- [x] Review the architecture against ADR 0003 and ADR 0004. Name the concrete cost
      of each structure you propose to change.

| Dependency                      | Use in `src/`    | Question                                                                                   |
| ------------------------------- | ---------------- | ------------------------------------------------------------------------------------------ |
| `@mantine/hooks`                | 5 hooks, 5 files | Is a local version of each hook small and correct?                                         |
| `@tabler/icons-react`           | 7 icons, 3 files | Inline the SVGs?                                                                           |
| `clsx`                          | 2 files          | Replace with string joins?                                                                 |
| `react-error-boundary`          | 2 files          | Is one local class component enough?                                                       |
| `rsbuild-plugin-virtual-module` | 1 call           | Does Rspack's `experiments.VirtualModulesPlugin` cover it? Upstream uses the same package. |
| `@uiw/codemirror-theme-vscode`  | 1 file           | Can Rspress CSS variables supply the theme (ADR 0005)?                                     |
| `react-resizable-panels`        | 1 file           | Keep, unless the audit finds a problem.                                                    |
| `@uiw/react-codemirror`         | 1 file           | Closed: `.shelved-questions.md`, "Own the editor".                                         |
| `sucrase`                       | 1 dynamic import | Closed: ADR 0002. Last release is 2025-11, so check for unsupported syntax.                |

Install size and maintenance are valid reasons to drop a dependency. A payload
reason needs a measurement (ADR 0004).

**Done when:** `AUDIT.md` covers every directory in `src/`, and the user has
marked which findings to fix.

### [ ] 6. Fixes

One session per theme. Phase 5 adds its themes to this list.

- [x] Recompile a page when a file its demo imports changes:
      `demoDependencyLoader.ts`.
- [x] Theme A, MDX scan and build cache: F10, F11. Replaced
      `rsbuild-plugin-virtual-module`.
- [ ] Theme B, editor and preview state: F12, F13, F14, F18, F19, F22, F23.
      Add the DOM test environment (D1).
- [ ] Theme C, import resolution: F15, F16, F17, F20, F21.
- [ ] Theme D, docs and consistency: F24, F25. Inline the `@tabler/icons-react` icons
      and `clsx`.

Tests. Write the failing test first, and check that it fails for the reason in the
finding.

- **Theme B** has no unit coverage today, so add the DOM test environment before
  any fix. F12, F13, F14, F18, F19 and F23 were reproduced in jsdom, so each needs
  a test there. F13 needs a package load that the test can delay. F22 is layout,
  which jsdom does not compute: add an e2e test with a demo taller than the panel.
  With the DOM environment in place, also cover the four `ui` options that
  `CLAUDE.md` lists as untested.
- **Theme C** has good suites. Add the F15 and F16 cases to
  `buildToRuntime.test.ts`, because the bug is that the two halves disagree and a
  test of one half cannot show it. F17, F20 and F21 need a case in the unit test of
  the file they change.
- **Theme D** needs no new tests, apart from a case in `parseCodeMeta.test.ts` if the
  parser changes. The icons and `clsx` are visual: run e2e and ask the user to look
  at the toolbar.

**Done when:** `AUDIT.md` is empty and deleted.

### [ ] 7. Release

- [ ] Measure payload again (`docs/measuring-payload.md`) if the README figures
      changed or a new claim is added. The current figures are for
      `@rspress/core@2.0.18`.
- [ ] Test the packed tarball on `@rspress/core` 2.0.0, the lowest version in the
      peer range. CI tests only the installed version. Repeat the two cached builds
      from `packages/rspress/tests/site/`, then mount a demo and edit its MDX in dev.
- [ ] Follow `packages/rspress/RELEASING.md`. The user runs the publish step.

## Upstream state (2026-12-26)

- `@rspress/core`, `plugin-playground` and `plugin-preview` are at 2.2.1. This repo
  uses `@rspress/core` 2.2.1 since phase 2.
- 2.1.0: SSG-MD, sitemap, clean URLs and anchor checks are on by default.
  Navigation uses React Router data mode.
- 2.2.0: `filename` fence meta with file icons, refactored SSG-MD output.
- `plugin-playground` 2.2.1, compared with 2.0.18 from the npm tarballs:
  - Same design: single-file demos, Monaco 0.43.0 and Babel 7.22.20 from cdnjs,
    static imports for all externals. The README's comparison still describes it.
  - Changed: import parser is `@swc-next/parser`, quotes are stripped from fence
    meta values, the editor follows changes to its `code` prop, peer range is
    `@rspress/core ^2.1.0-beta.2`.
- Weekly npm downloads: 605 for `plugin-playground`.

## Handoff

- Phase 5: findings are in `packages/rspress/AUDIT.md`. Each entry has
  the agreed fix. Theme B is next.
- Theme A added `pnpm test:site`: two real `rspress build` runs with the persistent
  cache on, about 6 seconds. `verify` and CI run it. The same two builds passed by
  hand on `@rspress/core` 2.0.0.
- Version numbers in this file are from npm on 2026-12-26.
- After phase 2, `pnpm check:all` passes on Node 24.24.0: 278 unit tests and 25
  e2e tests. CI has not run on these changes yet.
- The dev-mode fixes (`LiveDemoProvider.tsx`, `demoDependencyLoader.ts`) have no
  end-to-end test: unit tests have no DOM, and e2e runs the production build. They
  were checked with a dev server
  loaded in jsdom, on core 2.0.0 and 2.2.1.
- `pnpm outdated -r` lists two packages, both on purpose:
  - `three` 0.187.0 (latest 0.188.0): `postprocessing` 6.39.6 has the peer range
    `three <0.188.0`.
  - `@types/node` 24 (latest 26): it follows the Node major in `.node-version`.
- `@react-three/fiber` limits the React minor version. 9.8.2 allows `<19.4`, so
  update it together with React.
- `pnpm install` prints "Packages awaiting approval" for the agent skills in
  `@rspress/core` and `tsdown`. The exit code is 0. The user decides with
  `pnpm approve`.
- knip 6 prints a configuration hint about `.mdx` files. The exit code is 0.
- After a `@playwright/test` update, install its browser with
  `PLAYWRIGHT_SKIP_BROWSER_GC=1 pnpm --filter website exec playwright install --only-shell chromium`.
  The variable keeps the browser revisions of other projects.
