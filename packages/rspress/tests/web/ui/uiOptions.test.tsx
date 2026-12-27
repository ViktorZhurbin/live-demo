import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getCode, getEditorView, renderDemo } from "./renderDemo";

const APP = "export const App = () => <p>demo</p>;";
const oneFile = { "App.tsx": APP };
const twoFiles = { "App.tsx": APP, "label.ts": `export const label = "";` };

const getTab = (name: string) => screen.queryByRole("button", { name });

describe("controlPanel.hide", () => {
	it("shows the toolbar by default", async () => {
		await renderDemo({ files: oneFile });

		expect(screen.queryByTitle("Toggle fullscreen")).not.toBeNull();
	});

	it("hides the whole toolbar", async () => {
		await renderDemo({ files: oneFile, ui: { controlPanel: { hide: true } } });

		for (const title of ["Split view", "Toggle code wrap", "Toggle fullscreen"])
			expect(screen.queryByTitle(title)).toBeNull();
	});
});

describe("fileTabs", () => {
	it("shows a tab per file by default, for a single file too", async () => {
		await renderDemo({ files: oneFile });

		expect(getTab("App.tsx")).not.toBeNull();
	});

	it("`hide` hides the tabs of a multi-file demo", async () => {
		await renderDemo({ files: twoFiles, ui: { fileTabs: { hide: true } } });

		expect(getTab("App.tsx")).toBeNull();
		expect(getTab("label.ts")).toBeNull();
	});

	it("`hideSingleTab` hides the tab of a single-file demo", async () => {
		await renderDemo({
			files: oneFile,
			ui: { fileTabs: { hideSingleTab: true } },
		});

		expect(getTab("App.tsx")).toBeNull();
	});

	it("`hideSingleTab` keeps the tabs of a multi-file demo", async () => {
		await renderDemo({
			files: twoFiles,
			ui: { fileTabs: { hideSingleTab: true } },
		});

		expect(getTab("App.tsx")).not.toBeNull();
		expect(getTab("label.ts")).not.toBeNull();
	});
});

describe("editor.tabSize", () => {
	const pressTab = () =>
		act(() => {
			fireEvent.keyDown(getEditorView().contentDOM, { key: "Tab", keyCode: 9 });
		});

	it("indents by 2 spaces by default", async () => {
		await renderDemo({ files: oneFile });
		pressTab();

		expect(getCode()).toBe(`  ${APP}`);
	});

	it("sets the number of spaces per indent level", async () => {
		await renderDemo({ files: oneFile, ui: { editor: { tabSize: 4 } } });
		pressTab();

		expect(getCode()).toBe(`    ${APP}`);
	});
});
