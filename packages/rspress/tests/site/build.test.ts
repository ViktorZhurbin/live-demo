/**
 * Runs the real `rspress build` with the built plugin on a one-page site, twice,
 * with core's persistent cache on. Covers what no other test reaches: the wiring
 * in `plugin.ts`, and a second build that starts from the first one's cache
 * (`website/` turns that cache off). Needs `dist/`, so run `build:lib` first.
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

const packageDir = path.join(__dirname, "../..");

// Inside the package so that the site resolves its dependencies. `build/` is
// git-ignored.
const siteDir = path.join(packageDir, "build/test-site");
const pagePath = path.join(siteDir, "docs/index.mdx");

const rspressBin = path.join(
	path.dirname(fileURLToPath(import.meta.resolve("@rspress/core"))),
	"../bin/rspress.js",
);

// The page also needs core's preprocessing to parse, see `preprocessMdx.ts`.
const PAGE = `---
title: Test
description: The <Button> component
---

# Test {#custom-id}

%REPLACED%

\`\`\`jsx live
export const App = () => <div>first</div>;
\`\`\`
`;

const DEMO_WITH_NEW_IMPORT = `
\`\`\`jsx live
import clsx from "clsx";

export const App = () => <div className={clsx("a")}>second</div>;
\`\`\`
`;

const CONFIG = `
import { liveDemoPluginRspress } from "@live-demo/rspress";

export default {
	root: "docs",
	replaceRules: [{ search: "%REPLACED%", replace: "Replaced text" }],
	plugins: [liveDemoPluginRspress()],
};
`;

/** Builds in a new process, so that only the on-disk cache carries over. */
const buildSite = async () => {
	const { NODE_ENV: _, RSPRESS_PERSISTENT_CACHE: __, ...env } = process.env;

	const { stdout, stderr } = await promisify(execFile)(
		process.execPath,
		[rspressBin, "build"],
		{ cwd: siteDir, env },
	);

	return stdout + stderr;
};

/** The virtual module's import map, read back from the minified client scripts. */
const readRegisteredPackages = () => {
	const scriptsDir = path.join(siteDir, "doc_build/static/js");

	return fs
		.readdirSync(scriptsDir, { recursive: true, encoding: "utf8" })
		.filter((file) => file.endsWith(".js"))
		.map((file) => fs.readFileSync(path.join(scriptsDir, file), "utf8"))
		.flatMap((code) => [...code.matchAll(/\.set\(["'`]([^"'`]+)["'`],/g)])
		.map((match) => match[1]);
};

describe("rspress build", () => {
	beforeAll(() => {
		fs.rmSync(siteDir, { recursive: true, force: true });
		fs.mkdirSync(path.dirname(pagePath), { recursive: true });
		fs.writeFileSync(path.join(siteDir, "package.json"), '{"type":"module"}');
		fs.writeFileSync(path.join(siteDir, "rspress.config.mjs"), CONFIG);
		fs.writeFileSync(pagePath, PAGE);
	});

	afterAll(() => {
		fs.rmSync(siteDir, { recursive: true, force: true });
	});

	it("registers a package that a demo starts to import between two cached builds", async () => {
		const firstOutput = await buildSite();
		const firstPackages = readRegisteredPackages();

		// The plugin's own warnings, such as a missing `mdx-loader`.
		expect(firstOutput).not.toContain("[live-demo]");
		expect(firstPackages).toContain("react");
		expect(firstPackages).not.toContain("clsx");

		// Edit the existing page: a new route would invalidate core's cache.
		fs.appendFileSync(pagePath, DEMO_WITH_NEW_IMPORT);
		await buildSite();

		expect(readRegisteredPackages()).toContain("clsx");
	});
});
