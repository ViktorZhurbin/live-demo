import { describe, expect, it, vi } from "vitest";
import demoDependencyLoader, { pitch } from "~node/demoDependencyLoader";
import type { DemoDependencies } from "~node/remarkPlugin";

const PAGE = "/docs/page.mdx";

const createContext = (demoDependencies: DemoDependencies) => ({
	resourcePath: PAGE,
	addDependency: vi.fn<(file: string) => void>(),
	getOptions: () => ({ demoDependencies }),
});

describe("demoDependencyLoader", () => {
	it("registers this page's files and returns the source unchanged", () => {
		const context = createContext(
			new Map([
				[PAGE, new Set(["/docs/App.tsx", "/docs/Button.tsx"])],
				["/docs/other.mdx", new Set(["/docs/Other.tsx"])],
			]),
		);

		expect(demoDependencyLoader.call(context, "source")).toBe("source");
		expect(context.addDependency.mock.calls).toEqual([
			["/docs/App.tsx"],
			["/docs/Button.tsx"],
		]);
	});

	it("registers the previous compile's files before `mdx-loader` can throw", () => {
		const context = createContext(
			new Map([[PAGE, new Set(["/docs/App.tsx"])]]),
		);

		pitch.call(context);

		expect(context.addDependency).toHaveBeenCalledWith("/docs/App.tsx");
	});

	it("does nothing for a page that has not compiled yet", () => {
		const context = createContext(new Map());

		pitch.call(context);

		expect(context.addDependency).not.toHaveBeenCalled();
	});
});
