import { defineConfig } from "tsdown";

export default defineConfig([
	// Browser-side: React components
	{
		// `lazy` is a separate entry on purpose: it must reach the runtime only
		// through `import()`, so consumers can import it statically without
		// pulling the demo graph in. See its docblock.
		entry: ["./src/web/index.ts", "./src/web/lazy.tsx"],
		platform: "browser",
		outDir: "dist/web",
		deps: { neverBundle: ["@types/react", "_live_demo_virtual_modules"] },
		// package.json's "./web/index.css" export expects this exact filename.
		css: { fileName: "index.css" },
		dts: true,
		hash: false,
	},
	// Rspress plugin
	{
		entry: {
			index: "./src/plugin/index.ts",
			// Loaded by the bundler from its path in `dist/`, see `plugin.ts`.
			demoDependencyLoader: "./src/node/demoDependencyLoader.ts",
		},
		platform: "node",
		deps: {
			neverBundle: ["_live_demo_virtual_modules"],
			// @rspress/core's RspressPlugin type transitively references
			// @rsbuild/core's vendored CJS .d.ts files, which rolldown-plugin-dts
			// refuses to bundle. Keep the import type-only instead of inlined.
			dts: { neverBundle: ["@rspress/core"] },
		},
		outDir: "dist",
		dts: true,
		hash: false,
	},
]);
