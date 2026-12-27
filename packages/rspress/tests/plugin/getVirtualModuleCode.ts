import type { RspressPlugin } from "@rspress/core";

const loaderStub = {
	before: () => loaderStub,
	loader: () => loaderStub,
	options: () => loaderStub,
};

const mdxRule = {
	uses: new Map([["mdx-loader", {}]]),
	use: () => loaderStub,
};

/**
 * Runs the plugin's `bundlerChain` hook on a minimal chain and returns the source
 * it registers for `_live_demo_virtual_modules`.
 */
export const getVirtualModuleCode = (plugin: RspressPlugin): string => {
	const alias = new Map<string, string>();
	let virtualFiles: Record<string, string> = {};

	const chain = {
		get: () => "/site",
		resolve: { alias },
		plugin: () => ({
			use: (_plugin: unknown, [files]: [Record<string, string>]) => {
				virtualFiles = files;
			},
		}),
		module: {
			rules: {
				values: () => [{ oneOfs: { values: () => [mdxRule] } }],
			},
		},
	};

	const bundlerChain = plugin.builderConfig?.tools?.bundlerChain as any;

	bundlerChain(chain, { rspack: { experiments: {} } });

	return virtualFiles[alias.get("_live_demo_virtual_modules") ?? ""];
};
