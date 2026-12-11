import { expect, test } from "@playwright/test";
import { pages } from "./pages";

for (const path of pages) {
    test(`the last heading becomes current at the bottom of ${path}`, async ({
        page,
    }, testInfo) => {
        test.skip(
            testInfo.project.name !== "wide",
            "the side list only shows on wide windows",
        );

        await page.goto(path, { waitUntil: "networkidle" });
        const links = page.locator("starlight-toc a");
        test.skip((await links.count()) < 3, "too few headings to follow");

        await page.evaluate(() =>
            scrollTo(0, document.documentElement.scrollHeight),
        );
        await expect(links.last()).toHaveAttribute("aria-current", "true");
    });
}

test("the side list stays in place while the page scrolls", async ({
    page,
}, testInfo) => {
    test.skip(
        testInfo.project.name !== "wide",
        "the side list only shows on wide windows",
    );

    await page.goto("api/teams/", { waitUntil: "networkidle" });
    const list = page.locator(".right-sidebar");
    const before = await list.boundingBox();
    await page.evaluate(() => scrollTo(0, 5000));
    await page.waitForTimeout(200);
    const after = await list.boundingBox();
    expect(after!.y).toBe(before!.y);
});

test("there is no large gap between the article and the previous and next links", async ({
    page,
}) => {
    await page.goto("api/teams/", { waitUntil: "networkidle" });
    const gap = await page.evaluate(() => {
        const article = document
            .querySelector(".sl-markdown-content")!
            .getBoundingClientRect();
        const links = document
            .querySelector(".pagination-links")!
            .getBoundingClientRect();
        return links.top - article.bottom;
    });
    expect(gap).toBeLessThan(120);
});

test("a clicked heading stays current even when the page cannot scroll further", async ({
    page,
}, testInfo) => {
    test.skip(testInfo.project.name !== "wide", "wide windows only");
    await page.goto("api/teams/", { waitUntil: "networkidle" });
    const links = page.locator("starlight-toc a");
    const clicked = links.nth((await links.count()) - 2);
    await clicked.click();
    await page.waitForTimeout(1200);
    await expect(clicked).toHaveAttribute("aria-current", "true");
    await expect(links.last()).not.toHaveAttribute("aria-current", "true");
});

test("scrolling back up from the bottom picks an earlier heading", async ({
    page,
}, testInfo) => {
    test.skip(testInfo.project.name !== "wide", "wide windows only");
    await page.goto("api/teams/", { waitUntil: "networkidle" });
    const links = page.locator("starlight-toc a");
    await page.evaluate(() =>
        scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect(links.last()).toHaveAttribute("aria-current", "true");
    await page.mouse.wheel(0, -2500);
    await expect(links.last()).not.toHaveAttribute("aria-current", "true");
});
