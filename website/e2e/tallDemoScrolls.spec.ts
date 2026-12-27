import { expect, test } from "@playwright/test";

// jsdom computes no layout, so the unit suite can't cover this.
test("a demo taller than the preview panel can be scrolled from top to bottom", async ({
	page,
}) => {
	await page.goto("/guide/external/basic");

	const preview = page.getByTestId("preview");
	await expect(preview.getByText("Count is 0")).toBeVisible();

	await page.locator("#editor .cm-content").click();
	await page.keyboard.press("ControlOrMeta+A");
	await page.keyboard.insertText(`export const Basic = () => (
  <div style={{ height: 1200, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
    <span>Top edge</span>
    <span>Bottom edge</span>
  </div>
);`);

	for (const edge of ["Bottom edge", "Top edge"]) {
		await preview.getByText(edge).scrollIntoViewIfNeeded();
		await expect(preview.getByText(edge)).toBeInViewport({ ratio: 1 });
	}
});
