import { expect, test } from "@playwright/test";
import { pages } from "./pages";

for (const path of pages) {
    test(`tables fit their column on ${path}`, async ({ page }) => {
        await page.goto(path);
        const tables = await page.evaluate(() =>
            [...document.querySelectorAll(".sl-markdown-content table")].map(
                (table) => {
                    const frame = table.parentElement!.getBoundingClientRect();
                    const box = table.getBoundingClientRect();
                    const clipped = [
                        ...table.querySelectorAll("td, th"),
                    ].filter((cell) => cell.scrollWidth > cell.clientWidth + 1);
                    return {
                        overflows: box.right > frame.right + 1,
                        clipped: clipped.length,
                    };
                },
            ),
        );

        for (const table of tables) {
            expect(table.overflows).toBe(false);
            expect(table.clipped).toBe(0);
        }
    });
}

test("a long rule in the rate limits table wraps instead of running off the page", async ({
    page,
}) => {
    await page.goto("api/#rate-limits");
    const rule = page
        .locator("#rate-limits")
        .locator("xpath=following::table[1]")
        .locator("tbody tr")
        .first()
        .locator("td")
        .last();
    const box = await rule.boundingBox();
    const lineHeight = await rule.evaluate((cell) =>
        parseFloat(getComputedStyle(cell).lineHeight),
    );
    expect(box!.height).toBeGreaterThan(lineHeight * 2);
    expect(box!.width).toBeLessThan(700);
});

test("short names in the first columns stay on one line", async ({ page }) => {
    await page.goto("accounts/roles-and-permissions/");
    const split = await page.evaluate(() =>
        [...document.querySelectorAll(".sl-markdown-content td code")]
            .filter(
                (code) =>
                    code.textContent!.length <= 12 &&
                    code.getClientRects().length > 1,
            )
            .map((code) => code.textContent),
    );
    expect(split).toEqual([]);
});
