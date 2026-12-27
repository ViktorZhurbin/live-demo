/**
 * Repeats what core does to a page's source before it parses the MDX, so that the
 * scan accepts every page that core accepts. Core exports none of these steps: they
 * are copied from `compile` in its `dist/node/mdx/processor.js`, and
 * `preprocessMdx.test.ts` compares the copy with the installed version.
 */
import type { UserConfig } from "@rspress/core";

export type ReplaceRules = NonNullable<UserConfig["replaceRules"]>;

// Up to the closing dashes, or to the end of the file when there are none.
const FRONTMATTER_RE = /^\uFEFF?---(?!-)[\s\S]*?(?:\n---|$)/;

const HEADING_RE = /(?:^|\n)#{1,6}(?!#).*/g;

export const preprocessMdx = (
	source: string,
	replaceRules: ReplaceRules = [],
): string => {
	// Line breaks stay, so that parse errors point to the line on disk.
	let result = source.replace(FRONTMATTER_RE, (frontmatter) =>
		frontmatter.replace(/[^\n]/g, ""),
	);

	for (const { search, replace } of replaceRules) {
		result = result.replace(search, replace);
	}

	// `# Title {#id}`: MDX would read `{#id}` as an expression.
	return result.replace(HEADING_RE, (heading) =>
		heading.replace(/\\?\{#/, "\\{#"),
	);
};
