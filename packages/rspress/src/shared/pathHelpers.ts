import { LiveDemoLanguage } from "./constants";
import { LiveDemoError } from "./errors";
import type { PathWithAllowedExt } from "./types";

/** `.` or `..`, alone or followed by a slash */
const relativeImportRegex = /^\.{1,2}(\/|$)/;

export const isRelativeImport = (importPath: string) =>
	relativeImportRegex.test(importPath);

/**
 * Directory portion of a posix-style path, or "" for a bare file name.
 * Mirrors `path.dirname` for the subset of paths used as `files` keys —
 * this also runs in the browser, where `node:path` isn't available.
 */
export const getDirName = (filePath: string) => {
	const lastSlash = filePath.lastIndexOf("/");

	return lastSlash === -1 ? "" : filePath.slice(0, lastSlash);
};

/**
 * Resolve a relative import against the directory it was imported from,
 * producing the same posix-style key the build step assigns to each file.
 *
 * Leading `..` segments are preserved: a demo may import a file that sits
 * above its entry file's directory, and that file's key keeps the `../`
 * prefix so both sides agree on it.
 *
 * A path can also climb out of the entry's directory and come back into it.
 * `entryDir` holds the names needed to see that (see `LiveDemoPropsFromPlugin`).
 *
 * @example resolveRelativePath("x", "./utils") // "x/utils"
 * @example resolveRelativePath("x/y", "../utils") // "x/utils"
 * @example resolveRelativePath("", "../shared/theme") // "../shared/theme"
 * @example resolveRelativePath("..", "./Button/utils", "Button") // "utils"
 */
export const resolveRelativePath = (
	fromDir: string,
	importPath: string,
	entryDir = "",
) => {
	const segments = fromDir === "" || fromDir === "." ? [] : fromDir.split("/");

	for (const segment of importPath.split("/")) {
		if (segment === "" || segment === ".") continue;

		if (segment !== "..") {
			segments.push(segment);
			continue;
		}

		// Climbing above the base is legitimate (see doc comment), so keep the
		// `..` rather than popping a segment that isn't there.
		if (segments.length === 0 || segments.at(-1) === "..") {
			segments.push("..");
		} else {
			segments.pop();
		}
	}

	// Cancel each innermost `..` against the directory name it climbed out of.
	const entryDirNames = entryDir === "" ? [] : entryDir.split("/");
	let climbs = countClimbs(segments);

	while (climbs > 0 && segments[climbs] !== undefined) {
		if (segments[climbs] !== entryDirNames.at(-climbs)) break;

		segments.splice(climbs - 1, 2);
		climbs--;
	}

	return segments.join("/");
};

const countClimbs = (segments: string[]) =>
	segments.filter((segment) => segment === "..").length;

/** How many directories above its base a `resolveRelativePath` result starts. */
export const getClimbDepth = (filePath: string) =>
	countClimbs(filePath.split("/"));

/**
 * Extension of the file a path points at, or `undefined` if it has none.
 *
 * Reads the extension off the *base name*, not the whole path: a dot in a
 * parent directory (`/Users/my.app/Button`) must not be mistaken for the
 * file's extension. Likewise only the last dot counts, so `Button.test.tsx`
 * is a `tsx` file.
 */
export const getFileExt = (filePath: string) => {
	const baseName = filePath.slice(filePath.lastIndexOf("/") + 1);
	const lastDot = baseName.lastIndexOf(".");

	// `<= 0` also rejects dotfiles (".gitignore" has no extension, it *is* a name)
	return lastDot <= 0 ? undefined : baseName.slice(lastDot + 1);
};

/**
 * Whether a string is one of the supported source extensions.
 *
 * Uses `Object.hasOwn` rather than `in`: `"constructor" in LiveDemoLanguage`
 * is `true` via the prototype chain, which would make `Button.constructor`
 * look like a resolvable source file.
 */
export const isAllowedExt = (fileExt: string): fileExt is LiveDemoLanguage =>
	Object.hasOwn(LiveDemoLanguage, fileExt);

/** Whether an import names a directory outright: its last segment is `.`, `..` or empty. */
const isDirectoryImport = (importPath: string) =>
	/(^|\/)\.{0,2}$/.test(importPath);

/**
 * Candidate file paths an import could refer to, in resolution order.
 *
 * An import with an explicit supported extension resolves to itself.
 * Any other import expands to `<path>.<ext>` for every supported extension,
 * then to `<path>/index.<ext>` — so `./Button` finds either `Button.tsx` or
 * `Button/index.tsx`, and `./Button.styles` finds `Button.styles.ts`.
 *
 * `importPath` is the specifier as written. Joining it to a directory drops
 * the `..` or trailing slash that marks a directory import, which only an
 * index file can satisfy: `..` from `lib/demo` must not find `lib.ts`.
 */
export const getPossiblePaths = (
	filePath: string,
	importPath = filePath,
): PathWithAllowedExt[] => {
	const extensions = Object.keys(LiveDemoLanguage);
	const dirPrefix =
		filePath === "" || filePath.endsWith("/") ? filePath : `${filePath}/`;
	const indexPaths = extensions.map(
		(ext) => `${dirPrefix}index.${ext}` as PathWithAllowedExt,
	);

	if (isDirectoryImport(importPath)) return indexPaths;

	if (isAllowedExt(getFileExt(filePath) ?? "")) {
		return [filePath as PathWithAllowedExt];
	}

	return [
		...extensions.map((ext) => `${filePath}.${ext}` as PathWithAllowedExt),
		...indexPaths,
	];
};

/**
 * The error for an import none of whose `getPossiblePaths` exist. `./styles.css`
 * gets a message about the file type, since "check the path" would mislead.
 */
export const createUnresolvedImportError = (tokens: {
	importPath: string;
	importer?: string;
	mdxPath?: string;
}) => {
	const { importPath } = tokens;
	const fileExt = getFileExt(importPath);
	const isUnsupportedExt =
		fileExt !== undefined &&
		!isAllowedExt(fileExt) &&
		!isDirectoryImport(importPath);

	return new LiveDemoError(
		isUnsupportedExt ? "IMPORT_EXTENSION_NOT_SUPPORTED" : "IMPORT_NOT_RESOLVED",
		tokens,
	);
};
