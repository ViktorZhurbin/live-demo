import { useFullscreenElement } from "@mantine/hooks";
import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";
import { LiveDemoError } from "~shared/errors";
import type { LiveDemoFiles, LiveDemoPropsFromPlugin } from "~shared/types";
import type { LiveDemoRootProps } from "~web/types";

import { parseProps } from "./parseProps";

type LiveDemoContextValue = {
	files: LiveDemoFiles;
	setFiles: React.Dispatch<React.SetStateAction<LiveDemoFiles>>;

	activeFile: string;
	setActiveFile: React.Dispatch<React.SetStateAction<string>>;

	updateFiles: (update: LiveDemoFiles) => void;

	isDark: boolean;
	fullscreen: ReturnType<typeof useFullscreenElement>;
	options: LiveDemoPropsFromPlugin["options"];
	entryFileName: LiveDemoPropsFromPlugin["entryFileName"];
	entryDir: LiveDemoPropsFromPlugin["entryDir"];
	externalImports: LiveDemoPropsFromPlugin["externalImports"];
	initialWidth: number | undefined;
};

const LiveDemoContext = createContext<LiveDemoContextValue | undefined>(
	undefined,
);

type LiveDemoProviderProps = LiveDemoRootProps & {
	children: React.ReactNode;
};

function LiveDemoProvider({
	isDark,
	children,
	initialWidth,
	pluginProps: rawPluginProps,
}: LiveDemoProviderProps) {
	const fullscreen = useFullscreenElement();

	// Memoized because this JSON.parses every file's full source: unmemoized it
	// re-parsed the whole demo on every keystroke (each `setFiles` re-renders
	// this provider). `files` seeds the state below, and is read again only when
	// the source itself changes.
	//
	// It also gives `options` a stable identity, which consumers now rely on:
	// they merge it into their own props, and must not mutate it.
	const pluginProps = useMemo(
		() => parseProps(rawPluginProps),
		[rawPluginProps],
	);

	const [files, setFiles] = useState(pluginProps.files);
	const [activeFile, setActiveFile] = useState(pluginProps.entryFileName);

	// Fast Refresh keeps this state across a dev-server MDX edit, so new source
	// has to replace it explicitly. Compares the raw string, not `pluginProps`:
	// a page re-render passes a new props object with the same source, and that
	// must not discard what the reader typed.
	const [prevRawFiles, setPrevRawFiles] = useState(rawPluginProps.files);

	if (rawPluginProps.files !== prevRawFiles) {
		setPrevRawFiles(rawPluginProps.files);
		setFiles(pluginProps.files);

		if (!(activeFile in pluginProps.files)) {
			setActiveFile(pluginProps.entryFileName);
		}
	}

	const updateFiles = useCallback((update: LiveDemoFiles) => {
		setFiles((prevFiles) => ({ ...prevFiles, ...update }));
	}, []);

	return (
		<LiveDemoContext
			value={{
				files,
				setFiles,
				updateFiles,

				activeFile,
				setActiveFile,

				fullscreen,
				isDark,
				initialWidth,

				options: pluginProps.options,
				entryFileName: pluginProps.entryFileName,
				entryDir: pluginProps.entryDir,
				externalImports: pluginProps.externalImports,
			}}
		>
			{children}
		</LiveDemoContext>
	);
}

const useLiveDemoContext = () => {
	const context = useContext(LiveDemoContext);

	if (context === undefined) {
		throw new LiveDemoError("PROVIDER_MISSING");
	}

	return context;
};

export { LiveDemoProvider, useLiveDemoContext };
