import { expect, test } from "@playwright/test";

test("the top bar shows the logo, a pipe and Docs", async ({ page }) => {
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    const title = page.locator("header .site-title");

    await expect(title).toHaveAttribute("aria-label", "OpenCTF Docs");
    await expect(title.locator("svg[aria-label='OpenCTF']")).toBeVisible();
    await expect(title.locator("img")).toHaveCount(0);
    await expect(title.locator("span")).toHaveText(["|", "Docs"]);
    await expect(title).not.toContainText("OpenCTF Docs");
});

test("the logo is drawn in the text and accent colours of the brand", async ({
    page,
}) => {
    await page.goto("getting-started/");
    const [open, ctf] = await page
        .locator("header .site-title tspan")
        .evaluateAll((spans) =>
            spans.map((span) => getComputedStyle(span).fill),
        );
    expect(open).not.toBe(ctf);
});

test("the logo is in the first response, so it cannot pop in after the page", async ({
    request,
}) => {
    const html = await (await request.get("getting-started/")).text();
    const header = html.slice(
        html.indexOf("<header"),
        html.indexOf("</header>"),
    );
    expect(header).toContain('aria-label="OpenCTF"');
    expect(header).not.toMatch(/<img[^>]*logo/);
});

test("the title has no underline and the logo keeps its own letter case", async ({
    page,
}) => {
    await page.goto("getting-started/");
    const title = page.locator("header .site-title");
    await expect(title).toHaveCSS("text-decoration-line", "none");
    await expect(title.locator("svg")).toHaveCSS("text-transform", "none");
    await expect(title.locator("svg")).toHaveCSS("letter-spacing", "normal");
});

test("nothing in the interface is forced into capital letters", async ({
    page,
}) => {
    await page.goto("api/teams/", { waitUntil: "networkidle" });
    const forced = await page.evaluate(() =>
        [...document.querySelectorAll("body *")]
            .filter(
                (element) =>
                    getComputedStyle(element).textTransform === "uppercase",
            )
            .map(
                (element) =>
                    `${element.tagName.toLowerCase()}.${element.className}`,
            ),
    );
    expect(forced).toEqual([]);
});

test("the on this page list is a card like the rest of the interface", async ({
    page,
}, testInfo) => {
    test.skip(
        testInfo.project.name !== "wide",
        "the side list only shows on wide windows",
    );
    await page.goto("api/teams/", { waitUntil: "networkidle" });
    const card = page.locator(".right-sidebar-panel .sl-container");
    await expect(card).toHaveCSS("border-radius", "8px");
    await expect(card).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(card.locator("h2")).toHaveText("On this page");
});
