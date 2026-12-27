import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

/**
 * jsdom has no layout, so every element reports the same wide box.
 * `react-resizable-panels` ignores collapse and resize calls on a zero-size
 * group, and CodeMirror measures text through `Range`.
 */
const WIDTH = 1000;
const HEIGHT = 400;

const rect = new DOMRect(0, 0, WIDTH, HEIGHT);

class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}

beforeEach(() => {
	// Testing Library sets this and registers `cleanup` when it is first
	// imported, which with `isolate: false` covers only a worker's first file.
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

	vi.stubGlobal("ResizeObserver", ResizeObserverStub);

	vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(WIDTH);
	vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
		HEIGHT,
	);
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(rect);

	Range.prototype.getBoundingClientRect = () => rect;
	Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	localStorage.clear();
});
