/**
 * Pull the imported/re-exported path out of a single AST statement.
 *
 * Shared by the two things that need import specifiers at build time:
 * `analyzeModule` (a demo file read off disk) and `collectInlineImports` (an
 * inline block's source, which lives in the MDX and is never on disk). Keeping
 * one definition means both agree on which statements count as an import.
 */
import type { Program } from "@oxc-project/types";

/**
 * Covers plain imports and both re-export forms (`export { x } from` and
 * `export * from`) — anything else returns undefined. Type-only statements are
 * erased by the runtime compiler (Sucrase), so they're skipped here too,
 * whether `type` marks the statement (`import type { A }`) or every specifier
 * (`import { type A }`). A mixed `import { type A, B }` still counts.
 */
export const extractSourcePath = (
	statement: Program["body"][number],
): string | undefined => {
	if (statement.type === "ImportDeclaration") {
		const isTypeOnly =
			statement.importKind === "type" ||
			isEveryType(
				statement.specifiers.map(
					(specifier) =>
						specifier.type === "ImportSpecifier" &&
						specifier.importKind === "type",
				),
			);
		return isTypeOnly ? undefined : statement.source.value;
	} else if (statement.type === "ExportNamedDeclaration" && statement.source) {
		const isTypeOnly =
			statement.exportKind === "type" ||
			isEveryType(
				statement.specifiers.map(
					(specifier) => specifier.exportKind === "type",
				),
			);
		return isTypeOnly ? undefined : statement.source.value;
	} else if (statement.type === "ExportAllDeclaration") {
		if (statement.exportKind === "type") return undefined;
		return statement.source.value;
	}
	return undefined;
};

/** `import "pkg"` has no specifiers and is a value import, so empty is `false`. */
function isEveryType(specifiers: boolean[]) {
	return specifiers.length > 0 && specifiers.every(Boolean);
}
