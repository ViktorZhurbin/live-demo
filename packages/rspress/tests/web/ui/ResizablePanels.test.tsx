import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { LiveDemoPluginOptions } from "~shared/types";
import { LocalStorage } from "~web/constants/localStorage";
import { PanelsView } from "~web/constants/settings";

import { renderDemo } from "./renderDemo";

const files = { "App.tsx": "export const App = () => <p>demo</p>;" };

const mount = (ui: LiveDemoPluginOptions["ui"]) => renderDemo({ files, ui });

const chooseView = (view: PanelsView) =>
	act(async () => {
		fireEvent.click(screen.getByTitle(view));
	});

/** Panel sizes in percent. The library stores them as `flex-grow` fractions. */
const getSizes = () =>
	["editor", "preview"].map((id) =>
		Math.round(Number(screen.getByTestId(id).style.flexGrow) * 100),
	);

describe("ResizablePanels", () => {
	const autoSave = {
		resizablePanels: {
			autoSaveId: "test",
			defaultPanelSizes: { editor: "60%", preview: "40%" },
		},
	};

	it("collapses and restores a panel with the view toggle", async () => {
		await mount(autoSave);
		expect(getSizes()).toEqual([60, 40]);

		await chooseView(PanelsView.Preview);
		expect(getSizes()).toEqual([0, 100]);

		await chooseView(PanelsView.Split);
		expect(getSizes()).toEqual([60, 40]);
	});

	it("restores both panels in Split view after a reload in Preview view", async () => {
		await mount(autoSave);
		await chooseView(PanelsView.Preview);

		cleanup();
		await mount(autoSave);
		expect(getSizes()).toEqual([0, 100]);

		await chooseView(PanelsView.Split);
		expect(getSizes()).toEqual([60, 40]);
	});

	it("restores the sizes the reader chose after a reload", async () => {
		await mount(autoSave);

		await act(async () => {
			fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
		});
		const resized = getSizes();
		expect(resized).not.toEqual([60, 40]);

		cleanup();
		await mount(autoSave);
		expect(getSizes()).toEqual(resized);
	});

	it("shows both panels when the toolbar is hidden, whatever view is stored", async () => {
		localStorage.setItem(
			LocalStorage.PanelsView,
			JSON.stringify(PanelsView.Editor),
		);

		await mount({ controlPanel: { hide: true } });

		expect(getSizes()).toEqual([50, 50]);
	});
});
