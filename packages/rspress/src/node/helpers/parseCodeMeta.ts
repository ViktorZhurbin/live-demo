/**
 * Parses a fenced code block's `meta` string for the two tokens this plugin
 * cares about: the bare `live` flag and a `file="..."` entry. Must name the same
 * file as @rspress/core's `getCodeBlockMetaValue`, so it also takes the first
 * `file=` and keeps a `=` inside the value.
 *
 * Quotes are respected, so a bare word inside someone else's value (`title="A
 * live demo"`) doesn't turn a plain code block into a demo. Older cores in the
 * peer range split on spaces instead. There, a path with a space fails loudly.
 *
 * `playground` is accepted as an alias for `live`, so a site migrating off
 * `@rspress/plugin-playground` can swap the plugin registration without
 * touching its MDX. See `website/docs/guide/usage.mdx` for the tradeoff this
 * implies (this plugin can't coexist with the official one on the same site
 * once `playground` fences are in play).
 */
type CodeMeta = {
	isLive: boolean;
	/** The raw, still-prefixed path from `file="..."`, if present. */
	file?: string;
};

const FILE_KEY = "file=";

export const parseCodeMeta = (meta: string | null | undefined): CodeMeta => {
	const tokens = tokenize(meta);

	let file: string | undefined;
	for (const token of tokens) {
		if (!token.startsWith(FILE_KEY)) continue;

		const value = token.slice(FILE_KEY.length);
		// First one wins, matching core — a second `file=` is nonsense input,
		// but the two halves disagreeing on which file it names isn't.
		if (value) {
			file = value.replace(/["'`]/g, "");
			break;
		}
	}

	return {
		isLive: tokens.includes("live") || tokens.includes("playground"),
		file,
	};
};

/**
 * Splits on whitespace *outside* quotes, so a quoted value stays one token
 * however many spaces it contains. Quotes are kept — the `file=` branch above
 * strips them where they matter, and `isLive`'s whole-token match relies on
 * them still being there to tell `live` from `title="a live demo"`.
 *
 * An unbalanced quote (`title=Bob's demo live`) swallows the rest of the meta
 * into one token, so a trailing `live` stops matching. Left alone: the failure
 * is a demo that doesn't render, never one that renders from the wrong file. A
 * properly quoted `title="Bob's demo"` is unaffected, since the apostrophe sits
 * inside an already-open quote.
 */
function tokenize(meta: string | null | undefined): string[] {
	const tokens: string[] = [];
	let current = "";
	let openQuote: string | undefined;

	for (const char of meta ?? "") {
		if (openQuote) {
			if (char === openQuote) openQuote = undefined;
		} else if (char === '"' || char === "'" || char === "`") {
			openQuote = char;
		} else if (/\s/.test(char)) {
			if (current) tokens.push(current);
			current = "";
			continue;
		}

		current += char;
	}

	if (current) tokens.push(current);

	return tokens;
}
