import { expect, test } from "@playwright/test";
import { pages } from "./pages";

test("the site root opens the Getting started overview", async ({ page }) => {
    await page.goto("");
    await expect(page).toHaveURL(/\/getting-started\/$/);
});

test("every folder has an overview page", () => {
    const folders = new Set(pages.map((path) => path.split("/")[0]));
    expect(folders.size).toBeGreaterThanOrEqual(8);
    for (const folder of folders) expect(pages).toContain(`${folder}/`);
});

for (const path of pages) {
    test.describe(path, () => {
        test("has a title, a heading and no errors", async ({ page }) => {
            const problems: string[] = [];
            page.on("pageerror", (error) => problems.push(error.message));
            page.on("console", (message) => {
                if (message.type() === "error") problems.push(message.text());
            });

            await page.goto(path);
            await expect(page).toHaveTitle(/ \| OpenCTF Docs$/);
            await expect(page.locator("main h1")).toHaveCount(1);
            expect(problems).toEqual([]);
        });

        test("lists every page in the sidebar with the current one marked", async ({
            page,
        }) => {
            await page.goto(path);
            await expect(page.locator(".groups .group")).toHaveCount(10);
            await expect(page.locator(".groups details")).toHaveCount(10);
            await expect(page.locator(".groups details[open]")).toHaveCount(1);
            await expect(
                page.locator('.groups details[open] a[aria-current="page"]'),
            ).toHaveCount(1);
            await expect(page.locator(".groups li")).toHaveCount(pages.length);
            await expect(
                page.locator('.groups a[aria-current="page"]'),
            ).toHaveCount(1);
        });

        test("loads every image", async ({ page }) => {
            await page.goto(path);
            const broken = await page.evaluate(async () => {
                const images = [
                    ...document.querySelectorAll<HTMLImageElement>(
                        ".sl-markdown-content img",
                    ),
                ];
                images.forEach((image) => (image.loading = "eager"));
                const results = await Promise.all(
                    images.map((image) =>
                        image
                            .decode()
                            .then(() => null)
                            .catch(() => image.src),
                    ),
                );
                return results.filter(Boolean);
            });
            expect(broken).toEqual([]);
        });
    });
}
