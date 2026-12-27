import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";

/**
 * Stands in for the generated `_live_demo_virtual_modules` (aliased in
 * `vitest.config.ts`). `slow-package` stays pending until a test calls
 * `finishSlowPackage`.
 */
export const SLOW_PACKAGE = "slow-package";

const modules: Record<string, unknown> = {
	react: React,
	"react/jsx-runtime": jsxRuntime,
	[SLOW_PACKAGE]: { label: "from slow package" },
};

let slowPackage: Promise<void>;

export let finishSlowPackage: () => void;
export let failSlowPackage: (error: Error) => void;

export const resetSlowPackage = () => {
	slowPackage = new Promise((resolve, reject) => {
		finishSlowPackage = resolve;
		failSlowPackage = reject;
	});
};

resetSlowPackage();

export const loadImports = async (importNames: readonly string[]) => {
	if (importNames.includes(SLOW_PACKAGE)) await slowPackage;
};

export default function getImport(importName: string) {
	if (!(importName in modules)) {
		throw new Error(`Can't resolve ${importName}`);
	}

	return modules[importName];
}
