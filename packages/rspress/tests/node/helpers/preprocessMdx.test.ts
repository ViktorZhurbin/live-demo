import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

// Internal to core, so a core upgrade may move them. This test then fails to
// import, which is the cue to compare `preprocessMdx.ts` with core again.
import { applyReplaceRules } from "@rspress/core/dist/node/utils/applyReplaceRules.js";
import { escapeMarkdownHeadingIds } from "@rspress/core/dist/node/utils/escapeHeadingIds.js";
import { describe, expect, it } from "vitest";
import { preprocessMdx } from "~node/helpers/preprocessMdx";

// `@rspress/shared` is core's dependency, not ours: resolve it from core.
const requireFromCore = createRequire(
	fileURLToPath(import.meta.resolve("@rspress/core")),
);
const { loadFrontMatter } = await import(
	pathToFileURL(requireFromCore.resolve("@rspress/shared/node-utils")).href
);

const replaceRules = [
	{ search: /foo/g, replace: "bar" },
	{ search: "once", replace: "twice" },
];

/** The steps of `compile` in core's `dist/node/mdx/processor.js`. */
const preprocessLikeCore = (source: string) => {
	const { emptyLinesSource } = loadFrontMatter(source, "page.mdx", "");

	return escapeMarkdownHeadingIds(
		applyReplaceRules(emptyLinesSource, replaceRules),
	);
};

describe("preprocessMdx", () => {
	it.each([
		["no frontmatter", "# Title\n\nfoo once once foo\n"],
		["frontmatter", "---\ntitle: <A> {b\n---\n\n# Title\n"],
		["empty frontmatter", "---\n---\n# Title\n"],
		["unclosed frontmatter", "---\ntitle: a\n"],
		["a thematic break later on", "# Title\n\n---\n\ntext\n\n---\n"],
		["four dashes at the start", "----\n\ntext\n\n---\n"],
		["a value with dashes", "---\ntitle: a --- b\n---\ntext\n"],
		["text right after the closing dashes", "---\ntitle: a\n--- text\n"],
		["custom heading IDs", "# A {#a}\n\n## B {#b}\n\n### C \\{#c}\n"],
		["a heading ID outside a heading", "text {#a}\n\n####### B {#b}\n"],
		["replace rules in the frontmatter", "---\ntitle: foo\n---\nfoo\n"],
	])("matches core: %s", (_name, source) => {
		expect(preprocessMdx(source, replaceRules)).toBe(
			preprocessLikeCore(source),
		);
	});

	it("keeps every line where it is on disk", () => {
		const source = "---\r\ntitle: a\r\n---\r\n\r\n# Title\r\n";

		expect(preprocessMdx(source).split("\n").indexOf("# Title\r")).toBe(4);
	});
});
