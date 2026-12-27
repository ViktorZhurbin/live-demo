import { act, fireEvent, screen } from "@testing-library/react";
import { StateEffect } from "@uiw/react-codemirror";
import { describe, expect, it, vi } from "vitest";

import { getCode, getEditorView, renderDemo } from "./renderDemo";

const APP = "export const App = () => <p>demo</p>;";
const APP_WITH_IMPORT = `import { label } from "./label";\nexport const App = () => <p>{label}</p>;`;
const LABEL = `export const label = "hello";`;

const typeAtEnd = (text: string) =>
	act(() => {
		const view = getEditorView();

		view.dispatch({
			changes: { from: view.state.doc.length, insert: text },
			userEvent: "input.type",
		});
	});

const pressUndo = () =>
	act(() => {
		fireEvent.keyDown(getEditorView().contentDOM, {
			key: "z",
			keyCode: 90,
			ctrlKey: true,
		});
	});

describe("Editor", () => {
	it("undoes an edit in the active file", async () => {
		await renderDemo({ files: { "App.tsx": APP } });

		typeAtEnd("// edit");
		expect(getCode()).toBe(`${APP}// edit`);

		pressUndo();
		expect(getCode()).toBe(APP);
	});

	it("keeps a file's own source on undo after a tab switch", async () => {
		await renderDemo({
			files: { "App.tsx": APP_WITH_IMPORT, "label.ts": LABEL },
		});

		fireEvent.click(screen.getByRole("button", { name: "label.ts" }));
		expect(getCode()).toBe(LABEL);

		pressUndo();
		expect(getCode()).toBe(LABEL);
	});

	it("keeps an edit when the reader switches away and back", async () => {
		await renderDemo({
			files: { "App.tsx": APP_WITH_IMPORT, "label.ts": LABEL },
		});

		typeAtEnd("// edit");
		fireEvent.click(screen.getByRole("button", { name: "label.ts" }));
		fireEvent.click(screen.getByRole("button", { name: "App.tsx" }));

		expect(getCode()).toBe(`${APP_WITH_IMPORT}// edit`);
	});

	it("isn't reconfigured by typing", async () => {
		await renderDemo({ files: { "App.tsx": APP } });

		const dispatch = vi.spyOn(getEditorView(), "dispatch");

		for (const char of "abcde") typeAtEnd(char);

		const reconfigurations = dispatch.mock.calls
			.flat()
			.flatMap((spec) => ("effects" in spec ? (spec.effects ?? []) : []))
			.filter((effect) => effect.is(StateEffect.reconfigure));

		expect(getCode()).toBe(`${APP}abcde`);
		expect(reconfigurations).toHaveLength(0);
	});

	it("wraps lines when the reader turns wrapping on", async () => {
		await renderDemo({ files: { "App.tsx": APP } });
		expect(getEditorView().lineWrapping).toBe(false);

		fireEvent.click(screen.getByTitle("Toggle code wrap"));

		expect(getEditorView().contentDOM.className).toContain("cm-lineWrapping");
	});
});
