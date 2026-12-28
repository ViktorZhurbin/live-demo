import { act, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderDemo, setCode } from "./renderDemo";
import {
	failSlowPackage,
	finishSlowPackage,
	resetSlowPackage,
	SLOW_PACKAGE,
} from "./virtualModules";

const FAST = `export const App = () => <p>fast</p>;`;
const OTHER = `export const App = () => <p>other</p>;`;
const SLOW = `import { label } from "${SLOW_PACKAGE}";\nexport const App = () => <p>{label}</p>;`;

const DEBOUNCE_TIME = 800;

/** Scoped, because the editor shows the same text as source. */
const preview = () => within(screen.getByTestId("preview"));

/** Runs the debounced compile, and everything it can finish without waiting. */
const compile = () => act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_TIME + 1));

const settle = (finish: () => void) =>
	act(async () => {
		finish();
		await vi.advanceTimersByTimeAsync(0);
	});

beforeEach(() => {
	vi.useFakeTimers();
	resetSlowPackage();
	vi.spyOn(console, "error").mockImplementation(() => {});

	return () => {
		vi.useRealTimers();
	};
});

describe("Preview: overlapping compiles", () => {
	it("renders a slow compile that is still the latest", async () => {
		await renderDemo({ files: { "App.tsx": FAST } });
		await compile();

		setCode(SLOW);
		await compile();
		expect(preview().getByText("fast")).toBeTruthy();

		await settle(finishSlowPackage);
		expect(preview().getByText("from slow package")).toBeTruthy();
	});

	// The second edit restores the rendered source, so its compile is skipped.
	it("ignores an older compile after the edit is reverted", async () => {
		await renderDemo({ files: { "App.tsx": FAST } });
		await compile();

		setCode(SLOW);
		await compile();
		setCode(FAST);
		await compile();
		await settle(finishSlowPackage);

		expect(preview().queryByText("from slow package")).toBeNull();
		expect(preview().getByText("fast")).toBeTruthy();
	});

	it("ignores an older compile after a newer one rendered", async () => {
		await renderDemo({ files: { "App.tsx": FAST } });
		await compile();

		setCode(SLOW);
		await compile();
		setCode(OTHER);
		await compile();
		expect(preview().getByText("other")).toBeTruthy();

		await settle(finishSlowPackage);

		expect(preview().queryByText("from slow package")).toBeNull();
		expect(preview().getByText("other")).toBeTruthy();
	});

	it("ignores an older compile's error", async () => {
		await renderDemo({ files: { "App.tsx": FAST } });
		await compile();

		setCode(SLOW);
		await compile();
		setCode(OTHER);
		await compile();
		await settle(() => failSlowPackage(new Error("late failure")));

		expect(preview().queryByText("late failure")).toBeNull();
		expect(preview().getByText("other")).toBeTruthy();
	});
});

describe("Preview: thrown values that aren't errors", () => {
	it.each([
		[`"boom"`, "boom"],
		["null", "null"],
		["undefined", "undefined"],
	])("shows a module-level `throw %s`", async (thrown, message) => {
		await renderDemo({ files: { "App.tsx": `throw ${thrown};\n${FAST}` } });
		await compile();

		expect(preview().getByText(message)).toBeTruthy();
		expect(preview().queryByText("Loading demo…")).toBeNull();
	});

	it("shows one thrown during render", async () => {
		await renderDemo({
			files: { "App.tsx": `export const App = () => { throw "boom"; };` },
		});
		await compile();

		expect(preview().getByText("boom")).toBeTruthy();
	});
});

describe("Preview: demo props", () => {
	it("resolves imports that come back into the entry directory", async () => {
		await renderDemo({
			files: {
				"demo.tsx": `import { Button } from "..";\nexport const App = () => <Button />;`,
				"../index.ts": `export { Button } from "./Button/Button";`,
				"Button.tsx": `export const Button = () => <p>back</p>;`,
			},
			entryDir: "Button",
		});
		await compile();

		expect(preview().getByText("back")).toBeTruthy();
	});
});
