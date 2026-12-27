import { defineConfig } from "vitest/config";

/** Real `rspress build` runs, kept out of `pnpm test` because they are slow. */
export default defineConfig({
	test: {
		environment: "node",
		include: ["tests/site/**/*.test.ts"],
		testTimeout: 180_000,
	},
});
