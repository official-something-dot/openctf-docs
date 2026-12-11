import { expect, test } from "@playwright/test";
import { pages } from "./pages";

const components =
    /<\/?(Aside|Steps|Card|CardGrid|LinkCard|Shot|ShotRow|Endpoint|Tabs|TabItem|FileTree|RequestFlow)\b/;

test("the copy and markdown buttons sit under the title", async ({ page }) => {
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    const title = await page.locator("main h1").boundingBox();
    const copy = page.getByRole("button", { name: "Copy page" });
    const view = page.getByRole("link", { name: "View as Markdown" });
    await expect(copy).toBeVisible();
    await expect(view).toBeVisible();
    expect((await copy.boundingBox())!.y).toBeGreaterThan(title!.y);
    await expect(view).toHaveAttribute("href", "/getting-started/index.md");
});

test("copy page puts the markdown on the clipboard", async ({
    page,
    context,
}, testInfo) => {
    test.skip(testInfo.project.name !== "wide", "one size is enough");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Copy page" }).click();
    await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
    await expect(page.locator("[data-copy-page] .check-icon")).toBeVisible();
    await expect(page.locator("[data-copy-page] .copy-icon")).toBeHidden();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toMatch(/^# Getting started/);
});

for (const path of pages) {
    test(`the markdown version of ${path} is clean`, async ({
        request,
    }, testInfo) => {
        test.skip(testInfo.project.name !== "wide", "one size is enough");
        const response = await request.get(`${path}index.md`);
        expect(response.status()).toBe(200);
        expect(response.headers()["content-type"]).toContain("text/markdown");
        const text = await response.text();
        expect(text).toMatch(/^# .+/);
        expect(text).not.toMatch(/^import /m);
        expect(text).not.toMatch(components);
    });
}
