import { useDebouncedCallback } from "@mantine/hooks";
import {
	createElement,
	type FC,
	type ReactElement,
	useEffect,
	useRef,
	useState,
} from "react";
import { toError } from "~shared/errors";
import type { LiveDemoFiles } from "~shared/types";
import { prefetchImports } from "~web/compiler/prefetchImports";
import { runCode } from "~web/compiler/runCode";
import { PreviewSkeleton } from "~web/PreviewSkeleton";

const DEBOUNCE_TIME = 800;

export type CodeRunnerProps = {
	files: LiveDemoFiles;
	entryFileName: string;
	entryDir: string | undefined;
	/** Build-time list, used only to start loading this demo's externals early. */
	externalImports: string[] | undefined;

	error: Error | undefined;
	setError: (error: Error | undefined) => void;
};

/**
 * Compiles and evaluates the demo's `files` whenever they change, debounced
 * so every keystroke doesn't trigger a fresh Sucrase pass. Compile/eval errors
 * are caught here and handed to `setError` for `Preview`'s overlay.
 * `dynamicComponent` is left untouched on error, so the last successful
 * render stays mounted (dimmed) under the overlay instead of blanking.
 * Errors thrown during the demo component's own render are not caught here.
 * They propagate up to `Preview`'s `ErrorBoundary` instead.
 *
 * Two things happen on mount to keep first paint off a serial chain. The
 * demo's externals start downloading immediately, rather than after
 * compiling reveals them (`prefetchImports`), so they overlap the compiler's
 * own load; and the first compile skips the debounce, which otherwise spent
 * 800ms idle before even asking for Sucrase. Both only affect when work
 * starts. `runCode` still resolves whatever the demo really imports.
 *
 * "On mount" is later than page load: nothing in this subtree exists until
 * the demo nears the viewport, which is where `web/lazy.tsx` gates the whole
 * runtime chunk. So there's no separate viewport check here — mounting *is*
 * the signal.
 *
 * `prevFilesKey` guards against recompiling (and remounting the component,
 * losing its internal state) when `files` is a referentially-new object with
 * identical content — cheaper than comparing compiled output, since it skips
 * the compile entirely instead of only skipping the `setState` after it.
 */
export const CodeRunner = ({
	files,
	error,
	setError,
	entryFileName,
	entryDir,
	externalImports,
}: CodeRunnerProps) => {
	const [prevFilesKey, setPrevFilesKey] = useState("");
	const [dynamicComponent, setDynamicComponent] = useState<ReactElement | null>(
		null,
	);

	// A compile can wait on a package download, so an older one can finish after
	// a newer one. Only the latest may touch state.
	const latestRun = useRef(0);

	const getComponent = async (files: LiveDemoFiles) => {
		// Counted before the early return below: reverting an edit takes that
		// return, and still has to supersede the compile the edit started.
		const run = ++latestRun.current;

		try {
			const filesKey = JSON.stringify(files);

			if (filesKey === prevFilesKey && !error) return;

			// runCode lazily loads Sucrase and throws NO_DEFAULT_EXPORT itself if
			// the entry exported nothing, so there's no shape to re-check here —
			// and checking for a function would reject the memo()/forwardRef()
			// objects it deliberately allows.
			const component = await runCode({ entryFileName, entryDir, files });

			if (run !== latestRun.current) return;

			setError(undefined);
			setPrevFilesKey(filesKey);
			setDynamicComponent(createElement(component as FC));
		} catch (e) {
			if (run !== latestRun.current) return;

			// The overlay only shows the message; keep the stack reachable for
			// whoever is actually debugging the demo.
			console.error(e);
			setError(toError(e));
		}
	};

	const getComponentDebounced = useDebouncedCallback(
		getComponent,
		DEBOUNCE_TIME,
	);

	// Fire-and-forget: this is a head start, not the resolution path. A failure
	// here is left to surface from `runCode`'s own await, which reports it
	// against the import the demo actually asked for.
	useEffect(() => {
		prefetchImports(externalImports);
	}, [externalImports]);

	const hasCompiled = useRef(false);

	useEffect(() => {
		getComponentDebounced(files);

		// Nothing is on screen yet, so there's no keystroke burst to collapse and
		// nothing to gain from waiting out the debounce.
		if (!hasCompiled.current) {
			hasCompiled.current = true;
			getComponentDebounced.flush();
		}
	}, [getComponentDebounced, files]);

	// Distinguishes "not compiled yet" from "compiled to a component that
	// renders nothing": `dynamicComponent` holds the element, so it is non-null
	// after any successful compile. On a *failed* first compile `Preview` shows
	// the error overlay, which shouldn't sit on top of a loading skeleton.
	if (!dynamicComponent && !error) {
		return <PreviewSkeleton />;
	}

	return dynamicComponent;
};
