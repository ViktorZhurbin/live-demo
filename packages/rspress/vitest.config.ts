import { defineConfig } from "vitest/config";

// These files `vi.mock` the same virtual module with different factories. In a
// shared module registry, `src/web/compiler` stays bound to whichever mock
// loaded first, so they fail depending on file order.
const isolatedTests = [
	"tests/integration/**/*.test.{ts,tsx}",
	"tests/web/compiler/**/*.test.{ts,tsx}",
];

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
					exclude: ["tests/site/**", ...isolatedTests],
				},
			},
			{
				extends: true,
				test: { name: "isolated", include: isolatedTests },
			},
		],
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			// Only .ts: the build pipeline, module graph, and compiler are the
			// deterministic logic these unit tests target. .tsx files are React
			// components exercised (if at all) via integration/e2e, so including
			// them here would just drown the number in untested UI.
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
