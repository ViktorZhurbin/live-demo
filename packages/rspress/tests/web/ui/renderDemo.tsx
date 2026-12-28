import { act, render } from "@testing-library/react";
import { EditorView } from "@uiw/react-codemirror";
import type { LiveDemoFiles, LiveDemoPluginOptions } from "~shared/types";
import { LiveDemoRoot } from "~web/ui/LiveDemoRoot/LiveDemoRoot";

type DemoOptions = {
	/** The first file is the entry. */
	files: LiveDemoFiles;
	entryDir?: string;
	ui?: LiveDemoPluginOptions["ui"];
};

/**
 * Mounts the whole widget, with props in the shape `remarkPlugin` emits, and
 * waits for the compile that starts on mount.
 */
export const renderDemo = ({ files, entryDir, ui }: DemoOptions) =>
	act(async () => {
		render(
			<LiveDemoRoot
				isDark={false}
				initialWidth={1000}
				pluginProps={
					{
						files: JSON.stringify(files),
						entryFileName: JSON.stringify(Object.keys(files)[0]),
						...(entryDir && { entryDir: JSON.stringify(entryDir) }),
						...(ui && { options: JSON.stringify(ui) }),
					} as React.ComponentProps<typeof LiveDemoRoot>["pluginProps"]
				}
			/>,
		);
	});

export const getEditorView = () => {
	const editor = document.querySelector<HTMLElement>(".cm-editor");
	const view = editor && EditorView.findFromDOM(editor);

	if (!view) throw new Error("No editor is mounted");

	return view;
};

export const getCode = () => getEditorView().state.doc.toString();

/** Replaces the active file's source, as one edit by the reader. */
export const setCode = (code: string) =>
	act(() => {
		const view = getEditorView();

		view.dispatch({
			changes: { from: 0, to: view.state.doc.length, insert: code },
		});
	});
