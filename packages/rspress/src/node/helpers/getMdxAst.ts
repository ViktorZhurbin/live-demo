/** Parses an MDX file into an AST, for `visitFilePaths` to scan for demos and partials. */
import fs from "node:fs";

import { createProcessor } from "@mdx-js/mdx";
import type { Root } from "mdast";
import remarkGFM from "remark-gfm";
import { LiveDemoError } from "~shared/errors";

import { preprocessMdx, type ReplaceRules } from "./preprocessMdx";

const processor = createProcessor({
	format: "mdx",
	remarkPlugins: [remarkGFM],
});

export const getMdxAst = (
	filePath: string,
	replaceRules?: ReplaceRules,
): Root => {
	const mdxSource = fs.readFileSync(filePath, "utf-8");

	try {
		return processor.parse(preprocessMdx(mdxSource, replaceRules));
	} catch (error) {
		// The parser's own error has a position but not the file.
		throw new LiveDemoError(
			"PARSE_FAILED",
			{ filePath, errorMessage: formatParseError(error) },
			{ cause: error },
		);
	}
};

/** A `VFileMessage` keeps the position out of `message`, in `line` and `column`. */
function formatParseError(error: unknown): string {
	if (!(error instanceof Error)) return String(error);

	const { line, column } = error as { line?: number; column?: number };

	return line ? `${error.message} (${line}:${column})` : error.message;
}
