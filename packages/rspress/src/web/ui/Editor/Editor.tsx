import { javascript } from "@codemirror/lang-javascript";
import { vscodeDark, vscodeLight } from "@uiw/codemirror-theme-vscode";
import ReactCodeMirror, { EditorView } from "@uiw/react-codemirror";
import { useMemo } from "react";
import { useLiveDemoContext } from "~web/context/LiveDemoProvider";
import { useActiveCode } from "~web/hooks/useActiveCode";
import { useLocalStorageWrapCode } from "~web/hooks/useLocalStorage";

import "./Editor.css";

const language = javascript({ jsx: true, typescript: true });

export const Editor = () => {
	const { options, isDark, activeFile } = useLiveDemoContext();

	const theme = isDark ? vscodeDark : vscodeLight;
	const { code, updateCode } = useActiveCode();
	const [lineWrap] = useLocalStorageWrapCode();

	const tabSize = options?.editor?.tabSize ?? 2;

	// Memoized because the wrapper compares both by identity, and reconfigures
	// the whole editor when either changes.
	const extensions = useMemo(
		() => (lineWrap ? [EditorView.lineWrapping, language] : [language]),
		[lineWrap],
	);
	const basicSetup = useMemo(
		() => ({
			lineNumbers: false,
			foldGutter: false,
			autocompletion: false,
			tabSize,
		}),
		[tabSize],
	);

	return (
		<ReactCodeMirror
			// One editor per file. A shared one records the tab switch in its undo
			// history, so undo would put the previous file's source into this one.
			key={activeFile}
			value={code}
			onChange={updateCode}
			theme={theme}
			extensions={extensions}
			basicSetup={basicSetup}
		/>
	);
};
