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
- IDs start at F10. Earlier audits used F1 to F9. Fixed findings are removed:
  F10 to F23 and F26 so far.

## Decisions

Findings below do not reopen these, except where they say so.

| Decision                                                                                 | Source                                  |
| ---------------------------------------------------------------------------------------- | --------------------------------------- |
| No bundler, sandbox, iframe or non-React mount                                           | ADR 0001, ADR 0003                      |
| Sucrase, with specifiers read from its output. No JSX tag validation                     | ADR 0002                                |
| A page with no demo loads zero plugin bytes. Payload claims need a deploy measurement    | ADR 0004                                |
| Chrome colors come from `--rp-*` variables. Syntax colors are out of scope               | ADR 0005                                |
| Keep `@uiw/react-codemirror`                                                             | `.shelved-questions.md`                 |
| No static preview, no tree-shaking of externals                                          | `.shelved-questions.md`                 |
| CDN externals, CSS Modules, per-block meta, `previewLanguages` stay parked               | `.open-questions.md`                    |
| A build-side import that Sucrase later elides is accepted                                | `CLAUDE.md`, "The second contract"      |
| Build state is per plugin instance and passed as parameters. `warnOnce` is the exception | `CLAUDE.md`, "Build-time state"         |
| No Windows paths, option validation, `.md` demos, or recovery from failed reads          | `CLAUDE.md`, "Deliberately not handled" |
| `file=` needs an extension                                                               | `CLAUDE.md`, "Limitations"              |
| A syntax error in a demo file fails the build. One in an inline block does not           | `CLAUDE.md`, `collectInlineImports.ts`  |

## Verdict

Keep the architecture. The scan, the per-page transform, the lazy boundary and the
in-memory `require` each have one job, and ADR 0003 and ADR 0004 still hold. No
restructure is proposed.

The defects sit at the edges, in two places:

- **Where build and runtime resolve imports.** Fixed with theme C.
- **In the `.tsx` files,** which had no unit tests. Fixed with theme B.

## Findings

**Marked for fixing (2026-12-27):** all findings, except the docblock item in F25.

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

- **D2. Take syntax colors from Rspress?** See `@uiw/codemirror-theme-vscode` below.
  ADR 0005 leaves syntax colors out on purpose, so this needs an ADR change. **No.**
  Parked in `docs/explorations/.open-questions.md`.

## Dependencies

Install sizes are `du` on the installed package, not reader payload.

| Dependency                     | Verdict    | Reason                                                                                                                                                                                                      |
| ------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@tabler/icons-react`          | **inline** | 7 static icons, for a 43 MB package plus 34 MB of `@tabler/icons`. A local file of 7 SVGs has no logic to get wrong.                                                                                        |
| `clsx`                         | **inline** | 3 calls, each joining at most 2 class names. Low value: do it when those files change anyway.                                                                                                               |
| `@mantine/hooks`               | **keep**   | `useLocalStorage` syncs all demos on a page and across browser tabs. `useFullscreenElement` handles vendor prefixes. Local copies would be larger than the other three hooks save. No dependencies, active. |
| `react-error-boundary`         | **keep**   | `Preview` needs `resetKeys` and `onError`, and that reset logic is easy to get wrong. No dependencies, active.                                                                                              |
| `@uiw/codemirror-theme-vscode` | **keep**   | Core exposes `--shiki-token-*` variables, so a replacement is possible. It would match the site's code blocks and remove the `isDark` prop chain. It changes every demo's look: see D2.                     |
| `react-resizable-panels`       | **keep**   | F14 was our configuration, not a library fault. Active.                                                                                                                                                     |
| `@uiw/react-codemirror`        | **keep**   | Closed. F12 and F23 had small fixes on top of it.                                                                                                                                                           |
| `@codemirror/lang-javascript`  | **keep**   | The editor's language support. Active.                                                                                                                                                                      |
| `sucrase`                      | **keep**   | Closed. `using`, `accessor`, `satisfies`, `const` type parameters and the regex `v` flag all pass. `import defer` is rejected with a clear parse error. F17 was our configuration.                          |
| `oxc-parser`                   | **keep**   | Build-time only. Active.                                                                                                                                                                                    |
