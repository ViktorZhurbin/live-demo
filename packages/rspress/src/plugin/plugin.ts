import path from "node:path";
import { fileURLToPath } from "node:url";

import type { RspressPlugin } from "@rspress/core";
import type { ModuleCache } from "~node/helpers/analyzeModule";
import { getVirtualModulesCode } from "~node/helpers/getVirtualModulesCode";
import type { ReplaceRules } from "~node/helpers/preprocessMdx";
import { warnOnce } from "~node/helpers/warnOnce";
import { type DemoDependencies, remarkPlugin } from "~node/remarkPlugin";
import { visitFilePaths } from "~node/visitFilePaths";
import type { LiveDemoPluginOptions } from "~shared/types";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VIRTUAL_MODULE_NAME = "_live_demo_virtual_modules";

/**
 * Included by default for every demo
 *
 * `react/jsx-runtime` is what Sucrase's automatic JSX runtime emits an import
 * for (see `transformCode.ts`). Demo authors never write that import
 * themselves, so it can't be discovered by scanning their code the way other
 * externals are — it has to be here, or every JSX demo fails to resolve it.
 **/
const defaultModules = ["react", "react/jsx-runtime"];

export const liveDemoPluginRspress = (
	options?: LiveDemoPluginOptions,
): RspressPlugin => {
	const uniqueImports = new Set(defaultModules);

	// Per plugin-instance, not module-level (see `analyzeModule.ts`'s
	// docblock) — populated once by the scan, hit again by every remark
	// compile after that.
	const moduleCache: ModuleCache = new Map();
	const demoDependencies: DemoDependencies = new Map();

	// Injected per-page by remarkPlugin instead of registered as a global
	// component, so only pages with a demo pull in the demo runtime graph.
	const layoutPath = path.join(__dirname, "../static/LiveDemo.tsx");

	// Tracks `config.root`. The CLI (`rspress dev`/`build`) keeps its own
	// `docDirectory` equal to `config.root`, which is what @rspress/core's
	// `remarkFileCodeBlock` actually reads for the `/`-prefixed form of
	// `file=` — so under the CLI, this resolves against the same directory
	// core does. (Only diverges from a programmatic `dev({ docDirectory,
	// config })` call where `docDirectory !== config.root`, which the CLI
	// itself never does.) The `config` hook always runs before
	// `routeGenerated` (core calls `pluginDriver.modifyConfig()` before
	// `routeGenerated()` in both `dev.js` and `build.js`), so this is
	// populated by the time it's read below. The default here only matters
	// for direct callers of `visitFilePaths` (tests).
	let docRoot = path.resolve("docs");
	let replaceRules: ReplaceRules | undefined;

	return {
		name: "@live-demo/rspress",

		config(config) {
			docRoot = path.resolve(config.root ?? "docs");
			replaceRules = config.replaceRules;
			return config;
		},

		async routeGenerated(routes) {
			const filePaths = routes.map((route) => route.absolutePath);

			visitFilePaths({
				filePaths: filePaths,
				uniqueImports,
				docRoot,
				moduleCache,
				replaceRules,
			});
		},

		builderConfig: {
			tools: {
				bundlerChain(chain, { rspack }) {
					// Core runs `routeGenerated` before it creates the bundler config,
					// so `uniqueImports` is complete here. The code has to be the
					// file's content from the start: a transform that fills it in later
					// is skipped when the file comes from the persistent cache.
					const virtualModulePath = path.join(
						chain.get("context") ?? process.cwd(),
						`${VIRTUAL_MODULE_NAME}.js`,
					);

					chain.resolve.alias.set(VIRTUAL_MODULE_NAME, virtualModulePath);
					chain
						.plugin("live-demo-virtual-module")
						.use(rspack.experiments.VirtualModulesPlugin, [
							{ [virtualModulePath]: getVirtualModulesCode(uniqueImports) },
						]);

					// `mdx-loader` is core's internal name, not public API. It's the
					// same from 2.0.0 to 2.2.1, while the names of the rules around it
					// changed, so search by it alone.
					const mdxRule = chain.module.rules
						.values()
						.flatMap((rule) => rule.oneOfs.values())
						.find((oneOf) => oneOf.uses.has("mdx-loader"));

					if (!mdxRule) {
						warnOnce(
							"mdx-rule-missing",
							"[live-demo] This @rspress/core version has no `mdx-loader`. " +
								"Edits to files that a demo imports won't show up until its page recompiles.",
						);
						return;
					}

					mdxRule
						.use("live-demo-dependencies")
						.before("mdx-loader")
						.loader(path.join(__dirname, "demoDependencyLoader.mjs"))
						.options({ demoDependencies });
				},
			},
		},

		markdown: {
			remarkPlugins: [
				[
					remarkPlugin,
					{
						layoutPath,
						options: options?.ui,
						// Getter, not a value — see `getDocRoot`'s docblock on
						// `RemarkPluginProps` in `remarkPlugin.ts` for why.
						getDocRoot: () => docRoot,
						moduleCache,
						demoDependencies,
					},
				],
			],
		},
	};
};
