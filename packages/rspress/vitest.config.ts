import path from "node:path";

import { defineConfig } from "vitest/config";

// These files `vi.mock` the same virtual module with different factories. In a
// shared module registry, `src/web/compiler` stays bound to whichever mock
// loaded first, so they fail depending on file order.
const isolatedTests = [
	"tests/integration/**/*.test.{ts,tsx}",
	"tests/web/compiler/**/*.test.{ts,tsx}",
];

// React components, rendered in jsdom. Everything else stays on `node`.
const domTests = ["tests/web/ui/**/*.test.tsx"];

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		setupFiles: ["./tests/setup.ts"],
		projects: [
			{
				extends: true,
				test: {
					name: "shared",
					// Modules are evaluated once per worker instead of once per file.
					isolate: false,
					include: ["tests/**/*.test.{ts,tsx}"],
					// `tests/site` has its own config, `vitest.site.config.ts`.
					exclude: ["tests/site/**", ...isolatedTests, ...domTests],
				},
			},
			{
				extends: true,
				test: { name: "isolated", include: isolatedTests },
			},
			{
				extends: true,
				test: {
					name: "dom",
					environment: "jsdom",
					// One jsdom per worker. `setup.ts` resets it between tests.
					isolate: false,
					include: domTests,
					setupFiles: ["./tests/web/ui/setup.ts"],
				},
				resolve: {
					alias: {
						_live_demo_virtual_modules: path.resolve(
							import.meta.dirname,
							"tests/web/ui/virtualModules.ts",
						),
					},
				},
			},
		],
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			// Only .ts: the build pipeline, module graph, and compiler are the
			// deterministic logic these unit tests target. .tsx files are React
			// components covered by the `dom` project and e2e, where a line
			// percentage says little about behavior.
			include: ["src/**/*.ts"],
			exclude: [
				"src/**/*.d.ts",
				"src/**/index.ts",
				"**/*.test.{ts,tsx}",
				"tests/**",
			],
		},
	},
	resolve: {
		tsconfigPaths: true,
	},
});
