# Audit: `packages/rspress`

## Scope

- **Target:** `packages/rspress` at `9769b97`, 2026-12-27: `src/`, `static/`,
  `tests/`, build config, and the docs in `website/docs`.
- **Also answers** phase 5 of the revisit plan: a verdict per runtime dependency,
  and the architecture against ADR 0003 and ADR 0004.
- **How it was tested:** throwaway tests and builds in a copy outside the repo. UI
  findings ran in jsdom with simulated element sizes. "Scratch site" means a
  one-page Rspress 2.2.1 site that uses the built plugin with default settings.
- **Not covered:** nothing was checked in a real browser. Payload was not measured
  again. Nothing was tested on `@rspress/core` 2.0.0.
- IDs start at F10. Earlier audits used F1 to F9.

## Decisions

Findings below do not reopen these, except where they say so.

| Decision                                                                                 | Source                                   |
| ---------------------------------------------------------------------------------------- | ---------------------------------------- |
| No bundler, sandbox, iframe or non-React mount                                           | ADR 0001, ADR 0003                       |
| Sucrase, with specifiers read from its output. No JSX tag validation                     | ADR 0002                                 |
| A page with no demo loads zero plugin bytes. Payload claims need a deploy measurement    | ADR 0004                                 |
| Chrome colors come from `--rp-*` variables. Syntax colors are out of scope               | ADR 0005                                 |
| Keep `@uiw/react-codemirror`                                                             | `.shelved-questions.md`                  |
| No static preview, no tree-shaking of externals                                          | `.shelved-questions.md`                  |
| CDN externals, CSS Modules, per-block meta, `previewLanguages` stay parked               | `.open-questions.md`                     |
| A build-side import that Sucrase later elides is accepted                                | `CLAUDE.md`, "The second contract"       |
| Build state is per plugin instance and passed as parameters. `warnOnce` is the exception | `CLAUDE.md`, "Build-time state"          |
| No Windows paths, option validation, `.md` demos, or recovery from failed reads          | `CLAUDE.md`, "Deliberately not handled"  |
| `file=` needs an extension                                                               | `CLAUDE.md`, "Limitations"               |
| A syntax error in a demo file fails the build. One in an inline block does not           | `CLAUDE.md`, `collectInlineImports.ts`   |
| No DOM test environment (decided for the four `ui` options)                              | `CLAUDE.md`, "Testing". See **D1** below |

## Verdict

Keep the architecture. The scan, the per-page transform, the lazy boundary and the
in-memory `require` each have one job, and ADR 0003 and ADR 0004 still hold. No
restructure is proposed.

The defects sit at the edges, in three places:

- **Where the plugin repeats or relies on core's work.** The scan parses MDX
  itself but skips core's preprocessing (F10). The virtual module does not take
  part in core's persistent cache (F11).
- **Where build and runtime resolve imports.** The two halves disagree on
  directory imports (F15).
- **In the `.tsx` files,** which have no unit tests (F12, F13, F14, F18, F19).

The docs site hides F10 and F11: it has no page that triggers F10, and it sets
`buildCache: false`.

## Findings

**Marked for fixing (2026-12-27):** all findings, except the docblock item in F25.

### Theme A: MDX scan and build cache

**F10 · high · visible · confirmed.** Valid pages crash the build, demo or not.
`src/node/helpers/getMdxAst.ts:13`

Core strips frontmatter, applies `replaceRules` and escapes `{#id}` in headings
before it parses MDX. The scan parses the raw file. Each of these fails
`rspress build` and `rspress dev`:

- a heading with a custom anchor: `# Hello {#custom-id}`
- frontmatter that contains `<` or `{`: `description: The <Button> component`

The error does not name the page. On the scratch site both pages build without the
plugin and fail with it.

_Fix:_ in `getMdxAst`, blank out the frontmatter (keep the line count), apply
`replaceRules`, and escape heading IDs as core does. Add the file path to parse
errors. Add a fixture for each case. This copies core's steps, so point to core's
`mdx/processor.js` in a comment.

**F11 · high · visible · confirmed.** A build with a warm cache ships a broken demo
and exits 0. `src/plugin/plugin.ts:75`

Rspress turns on rspack's persistent cache by default.
`rsbuild-plugin-virtual-module` registers an empty file and fills it in a transform,
so the cached module stays valid when `uniqueImports` changes. Build a site, add a
demo that imports a package no demo used before, and build again: the package is
missing from the virtual module and the demo shows "Can't resolve". Reproduced with
`clsx` and `qrcode.react`. More builds do not fix it.
`RSPRESS_PERSISTENT_CACHE=false` does. A restarted dev server picked up the package.

_Fix:_ register `rspack.experiments.VirtualModulesPlugin` in the existing
`bundlerChain` hook, with the generated code as the file's content. In the scratch
copy this fixed the warm build, and it removes the dependency. It relies on
`routeGenerated` running before the bundler config is built, which holds in core
2.2.1. Check it on 2.0.0 too, the lowest version we support.

### Theme B: editor and preview state

**F12 · med · visible · confirmed.** Undo after a tab switch overwrites a file with
another file's source. `src/web/ui/Editor/Editor.tsx:18`

All tabs share one CodeMirror instance, and the wrapper puts the content swap in the
undo history. Open a multi-file demo, click the second tab, press Ctrl+Z: the second
file now holds the first file's code, and the preview breaks.

_Fix:_ `key={activeFile}` on `ReactCodeMirror` (checked). Undo history and scroll
position then reset on each tab switch.

**F13 · med · visible · confirmed.** An older compile can overwrite a newer one.
`src/web/ui/CodeRunner/CodeRunner.tsx:65`

`getComponent` is async and has no ordering guard. Add an import of a package that
loads slowly, then remove it: the second version renders, then the first one finishes
and replaces it. The preview no longer matches the editor until the next edit. A late
error does the same.

_Fix:_ count runs in a ref, and ignore a result or error from any run but the latest.
Increase the count before the early return for unchanged files: removing the import
restores the rendered source, so that run takes the early return.

**F14 · med · visible · confirmed.** With `autoSaveId`, Split view can come back with
a 1% panel. `src/web/ui/ResizablePanels/ResizablePanels.tsx:96`

The view toggle collapses a panel through the library, and `useDefaultLayout` saves
that 0/100 layout. Choose Preview, reload, choose Split: the editor opens at 1% and
that size is saved. The docs site sets `autoSaveId`, so it is affected.

_Fix:_ pass `onlySaveAfterUserInteractions: true` (checked; the option exists in
4.12.2, the lowest version we allow). Readers with a saved 0/100 layout keep it until
they drag the panel.

**F18 · low · visible · confirmed.** Some thrown values show no error.
`src/web/ui/CodeRunner/CodeRunner.tsx:84`

`setError(e as Error)` does not normalize. At module level, `throw "boom"` gives an
empty red overlay, and `throw null` leaves "Loading demo…" on screen forever.
_Fix:_ normalize in the `catch`, with one helper shared with `Preview`'s `handleError`.
Normalizing inside `setError` is not enough: `undefined` means "reset" there, so
`throw undefined` would still hang.

**F19 · low · visible · confirmed.** A hidden toolbar can lock the reader in one view.
`src/web/ui/ResizablePanels/ResizablePanels.tsx:53`

The view is read from `localStorage` even when `controlPanel.hide` is set. A reader
who chose "Editor" before the site hid the toolbar never sees the preview again.
_Fix:_ use Split when the toolbar is hidden.

**F22 · low · visible · reasoned.** The top of a tall demo cannot be reached.
`src/web/ui/Preview/Preview.module.css:1`

The wrapper has a fixed height and `align-items: center`, inside a scrolling panel.
Content taller than the panel overflows at both ends, and the top part cannot be
scrolled to. A demo taller than 400px in a browser would confirm it.
_Fix:_ `align-items: safe center`, and the same for `justify-content`.

**F23 · low · internal · confirmed.** The editor is reconfigured on every keystroke.
`src/web/ui/Editor/Editor.tsx:22`

`extensions` and `basicSetup` are new objects on each render, and the wrapper
reconfigures when they change: 5 keystrokes, 5 reconfigurations. _Fix:_ `useMemo` for
both.

### Theme C: import resolution

**F15 · med · visible · confirmed.** Imports of a directory by dots alone fail.
`src/shared/pathHelpers.ts:6`

| Import  | Build                                                    | Runtime                            |
| ------- | -------------------------------------------------------- | ---------------------------------- |
| `".."`  | read as a package, so `import('..')` reaches the bundler | "Can't resolve .."                 |
| `"."`   | same                                                     | "Can't resolve ."                  |
| `"../"` | finds `../index.ts`                                      | "`..` isn't a supported file type" |
| `"./"`  | finds `index.ts`                                         | "Couldn't resolve `./`"            |

In the last two rows the build passes and the demo breaks for readers. Component
libraries often write `from ".."`.

_Fix:_ end the regex with `(\/|$)`, and treat a path that is empty or ends in `.`,
`..` or `/` as a directory in `getPossiblePaths`. Add all four to
`buildToRuntime.test.ts`.

**F16 · med · visible · confirmed.** `./Button.styles` is rejected although
`Button.styles.ts` exists. `src/shared/pathHelpers.ts:91`

`getFileExt` reads `styles` as the extension, and the build stops with "isn't a
supported file type". TypeScript and bundlers resolve this import.

_Fix:_ for an unknown extension, try the supported ones appended to the full name,
and keep the current error if none exists, so `./styles.css` still gets the clear
message. `getPossiblePaths` throws before any lookup today, so both callers change:
`resolveFileInfo` and `resolveLocalImport`. Add the case to `buildToRuntime.test.ts`.

**F17 · low · visible · confirmed.** `<string>value` in a `.ts` file builds but fails
in the browser. `src/web/compiler/transformCode.ts:52`

The `jsx` transform is always on, so Sucrase reads the assertion as JSX. Generic
arrows (`<T>(x: T) => x`) work. The docblock says a check on the extension "bought
nothing"; this is the case it missed. _Fix:_ leave out `jsx` for `.ts` files.

**F20 · low · visible · confirmed.** `import { type Root } from "hast"` reaches the
bundler. `src/node/helpers/extractSourcePath.ts:22`

Only `import type { … }` is skipped. The package is added to the virtual module and
downloaded for nothing. For a package that has only types, the site build should fail
(reasoned). This does not need Sucrase's elision rules: the syntax alone decides.
_Fix:_ also skip a statement whose specifiers are all marked `type`.

**F21 · low · visible · confirmed.** Two cases where an import is found on one side
only:

- `src/node/helpers/collectInlineImports.ts:40`: a type annotation in a `jsx live`
  block makes oxc return no imports. The runtime accepts the same code, so the demo
  fails with "Can't resolve" for a package it does import. _Fix:_ parse inline
  blocks as `tsx`, except `ts`.
- `src/web/compiler/transformCode.ts:104`: `/* note */ import a from "a"` on one line
  is not matched by `REQUIRE_RE`, so `a` is not loaded before evaluation. _Fix:_
  allow `*/` before the match, and add the case to `transformCode.test.ts`.

### Theme D: docs and consistency

**F24 · low · internal · confirmed.** Comments and docs that no longer match the code.

- `src/web/compiler/runCode.ts:23` says a newly typed import of a package the build
  never saw "still works". It throws `EXTERNAL_IMPORT_NOT_FOUND`.
  `.open-questions.md:29` repeats it, and `src/shared/types.ts:22` implies it.
- `src/node/helpers/parseCodeMeta.ts:1` describes core's old parser. Core 2.2.1 uses
  `getCodeBlockMetaValue`, which respects quotes and keeps a `=` in the value. This
  plugin cuts `file="./a=b.tsx"` at the second `=`. That fails loudly.
- `src/node/helpers/getMdxAst.ts:1` says it scans for `<code>` elements only.
- `src/web/compiler/prefetchImports.ts:10` mentions external demos only. Inline demos
  send `externalImports` too.
- `src/web/lazy.tsx:16` calls `static/LiveDemo.tsx` the only consumer.
  `website/components/HomeDemo.tsx` is another.
- `src/web/ui/LiveDemoRoot/LiveDemoRoot.tsx:11` says `static/LiveDemo.tsx` renders
  it. That file renders `LiveDemoLazy`.
- `website/components/HomeDemo.tsx:14` and
  `website/e2e/resizablePanelsNoLayoutFlash.spec.ts:3` point to an older `AUDIT.md`.
- `website/docs/guide/usage.mdx:96` says `Button` is available "without being listed
  anywhere", like `react`. It works only if some demo on the site imports it.

**F25 · low · internal · confirmed.** Consistency sweep.

- Not marked for fixing: shorten these only when a file is edited anyway. 29
  docblocks are longer than the 8 lines `CLAUDE.md` calls a smell. The longest are
  `visitFilePaths.ts` (34), `collectDemoFiles.ts` (30) and `getVirtualModulesCode.ts`
  (28).
- `remarkPlugin.ts:167` and `:207` build the same node in two places. One helper
  covers both.
- `LiveDemoProvider.tsx:17` exposes `setFiles`, which no consumer reads.
- `errors.ts:74` repeats the `UNEXPECTED` title that `messages.ts:118` defines.
- `importer` is optional in `resolveFileInfo` and `resolvePrefixedPath`, but every
  caller in `src/` passes it.

## Decisions made (2026-12-27)

- **D1. Add a DOM test environment?** `CLAUDE.md` rejected one for the four `ui`
  options. New evidence: six of the UI findings above were reproduced in jsdom with
  about 50 lines of setup. **Yes, with theme B.** Only the test files that need a DOM
  use it, the rest stay on `node`. Update "The `ui` options have no behavioral
  coverage" in `CLAUDE.md`, since its reasoning no longer holds.
- **D2. Take syntax colors from Rspress?** See `@uiw/codemirror-theme-vscode` below.
  ADR 0005 leaves syntax colors out on purpose, so this needs an ADR change. **No.**
  Parked in `docs/explorations/.open-questions.md`.

## Dependencies

Install sizes are `du` on the installed package, not reader payload.

| Dependency                      | Verdict     | Reason                                                                                                                                                                                                      |
| ------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rsbuild-plugin-virtual-module` | **replace** | Causes F11. Rspack's own `VirtualModulesPlugin`, which it wraps, does the job in a few lines.                                                                                                               |
| `@tabler/icons-react`           | **inline**  | 7 static icons, for a 43 MB package plus 34 MB of `@tabler/icons`. A local file of 7 SVGs has no logic to get wrong.                                                                                        |
| `clsx`                          | **inline**  | 3 calls, each joining at most 2 class names. Low value: do it when those files change anyway.                                                                                                               |
| `@mantine/hooks`                | **keep**    | `useLocalStorage` syncs all demos on a page and across browser tabs. `useFullscreenElement` handles vendor prefixes. Local copies would be larger than the other three hooks save. No dependencies, active. |
| `react-error-boundary`          | **keep**    | `Preview` needs `resetKeys` and `onError`, and that reset logic is easy to get wrong. No dependencies, active.                                                                                              |
| `@uiw/codemirror-theme-vscode`  | **keep**    | Core exposes `--shiki-token-*` variables, so a replacement is possible. It would match the site's code blocks and remove the `isDark` prop chain. It changes every demo's look: see D2.                     |
| `react-resizable-panels`        | **keep**    | F14 is our configuration, not a library fault. Active.                                                                                                                                                      |
| `@uiw/react-codemirror`         | **keep**    | Closed. F12 and F23 have small fixes on top of it.                                                                                                                                                          |
| `@codemirror/lang-javascript`   | **keep**    | The editor's language support. Active.                                                                                                                                                                      |
| `sucrase`                       | **keep**    | Closed. `using`, `accessor`, `satisfies`, `const` type parameters and the regex `v` flag all pass. `import defer` is rejected with a clear parse error. F17 is our configuration.                           |
| `oxc-parser`                    | **keep**    | Build-time only. Active.                                                                                                                                                                                    |
