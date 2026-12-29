# Reader payload: Live Demo 3.1 vs. plugin-playground 2.2

## Terms

- **Live Demo** — this plugin at 3.1.0 (measured on `main` just before the version bump)
- **plugin-playground** — `@rspress/plugin-playground@2.2.1`, the official plugin

Both on `@rspress/core@2.2.1`. `@live-demo/rspress@2.0.6` was last measured in
[asset-size-4](./asset-size-4-comparison.md).

## Runtime cost

Size in kB:

|                  | Live Demo | plugin-playground |
| ---------------- | --------: | ----------------: |
| editor           |     199.2 |             762.4 |
| editor's workers |         — |             909.2 |
| compiler         |      48.5 |             386.2 |
| **total**        | **247.6** |        **2057.8** |

On a page with no demo, neither plugin loads an editor or a compiler. Measured on
real Cloudflare Workers deploys of the same site.

## What loads, and when

**On a page with no demo:** only site chrome, for both. Each plugin adds a little CSS to
the site-wide stylesheet; Live Demo's page is 3.2 kB larger in total, mostly CSS and
the docs site's own homepage demo wrapper.

plugin-playground 2.0.18 preloaded Monaco (681.6 kB) on every page. 2.2.1 adds the
preload tags only where an editor renders.

**Only once a demo is on the page:**

|                          |           Live Demo | plugin-playground |
| ------------------------ | ------------------: | ----------------: |
| editor                   | CodeMirror 199.2 kB |   Monaco 762.4 kB |
| editor's workers         |                   — |          909.2 kB |
| compiler                 |     Sucrase 48.5 kB |    Babel 386.2 kB |
| union of all demos' deps |  0 — per-demo chunk |          989.0 kB |

Live Demo also waits until the demo is near the viewport.

**What this run didn't establish:** which packages make up the 989.0 kB union chunk
beyond three.js. It also holds plugin-playground's own UI code, which can't be separated.

## Per-page totals

The 235.2 kB of Live Demo's no-demo page is subtracted from every cell. Size in kB:

| page                            |             Live Demo | plugin-playground |
| ------------------------------- | --------------------: | ----------------: |
| no demo                         |                 **0** |              −3.2 |
| one demo importing only `react` |             **257.4** |            3045.9 |
| + a second demo below the fold  | **+6.7** on scrolling |                +0 |

The React-demo row, broken down:

|                                 | Live Demo | plugin-playground |
| ------------------------------- | --------: | ----------------: |
| editor                          |     199.2 |             762.4 |
| editor's workers                |         — |             909.2 |
| compiler                        |      48.5 |             386.2 |
| union chunk / other demos' deps |         0 |             989.0 |
| plugin UI                       |       7.6 |    in union chunk |
| residual (page prose, chrome)   |       2.1 |              −0.9 |
| **total**                       | **257.4** |        **3045.9** |

These totals depend on what else is on the site, so the runtime cost above is the
headline. plugin-playground bundles every external used by any demo into one chunk, and
its React-only page fetches the same chunk as its three.js page. The three.js page itself
costs 1231.7 kB on Live Demo and 3041.1 kB on plugin-playground.

## Basis

Real Cloudflare Workers deploys, `transferSize` plus directly curled sizes for the four
files that Monaco's workers and stylesheet fetch. The deploys serve `zstd`, cdnjs serves
`br`. Two runs agreed within 0.4 kB on every page except Live Demo's three.js page
(1.5 kB). Two files that Monaco requests twice are counted once, which understates
plugin-playground by up to 83.0 kB.

Method: [`measuring-payload.md`](../measuring-payload.md).
