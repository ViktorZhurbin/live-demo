/**
 * Loader that makes the bundler watch every file a demo is built from.
 *
 * `remarkPlugin` reads those files itself, so the bundler doesn't know about
 * them, and core hands the loader's `addDependency` only to its own remark
 * plugins. This loader sits right after core's `mdx-loader` (see `plugin.ts`)
 * and registers what `remarkPlugin` recorded for the page.
 *
 * It's a separate build entry because the bundler loads it by file path.
 */
import type { DemoDependencies } from "./remarkPlugin";

type LoaderContext = {
	resourcePath: string;
	addDependency: (file: string) => void;
	getOptions: () => { demoDependencies: DemoDependencies };
};

/**
 * Runs before `mdx-loader`, with the previous compile's files. When a file has
 * a syntax error `mdx-loader` throws and the loader below never runs, so
 * without this the broken file would go unwatched and fixing it would do nothing.
 */
export function pitch(this: LoaderContext) {
	addDemoDependencies(this);
}

export default function demoDependencyLoader(
	this: LoaderContext,
	source: string,
) {
	addDemoDependencies(this);

	return source;
}

function addDemoDependencies(context: LoaderContext) {
	const { demoDependencies } = context.getOptions();

	for (const file of demoDependencies.get(context.resourcePath) ?? []) {
		context.addDependency(file);
	}
}
