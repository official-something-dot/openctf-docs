import { expect, test } from "@playwright/test";
import { pages } from "./pages";

const stacked = ["tablet", "phone", "small-phone"];
const phones = ["phone", "small-phone"];

for (const path of pages) {
    test(`layout holds on ${path}`, async ({ page }) => {
        await page.goto(path, { waitUntil: "networkidle" });
        {
            const width = await page.evaluate(() => ({
                scroll: document.documentElement.scrollWidth,
                client: document.documentElement.clientWidth,
            }));
            expect.soft(width.scroll).toBeLessThanOrEqual(width.client);
        }
        {
            const outside = await page.evaluate(() => {
                const limit = document.documentElement.clientWidth + 1;
                const clipped = (element: Element) => {
                    for (
                        let node = element.parentElement;
                        node && node !== document.body;
                        node = node.parentElement
                    ) {
                        const { overflowX } = getComputedStyle(node);
                        if (
                            ["auto", "scroll", "hidden", "clip"].includes(
                                overflowX,
                            )
                        )
                            return true;
                    }
                    return false;
                };
                return [...document.querySelectorAll("body *")]
                    .filter((element) => {
                        const box = element.getBoundingClientRect();
                        return (
                            box.width > 0 &&
                            box.right > limit &&
                            getComputedStyle(element).position !== "fixed" &&
                            !clipped(element)
                        );
                    })
                    .slice(0, 5)
                    .map(
                        (element) =>
                            `${element.tagName.toLowerCase()}.${element.className}`,
                    );
            });
            expect.soft(outside).toEqual([]);
        }
        {
            const tiny = await page.evaluate(() =>
                [...document.querySelectorAll("main *, header *")]
                    .filter((element) => {
                        const own = [...element.childNodes].some(
                            (node) =>
                                node.nodeType === Node.TEXT_NODE &&
                                node.textContent!.trim().length > 0,
                        );
                        const box = element.getBoundingClientRect();
                        return (
                            own &&
                            box.width > 0 &&
                            box.height > 0 &&
                            parseFloat(getComputedStyle(element).fontSize) < 11
                        );
                    })
                    .slice(0, 5)
                    .map(
                        (element) =>
                            `${element.tagName.toLowerCase()} ${getComputedStyle(element).fontSize}`,
                    ),
            );
            expect.soft(tiny).toEqual([]);
        }
    });
}

test("the search box is centred on the page and wide on large screens", async ({
    page,
}, testInfo) => {
    test.skip(stacked.includes(testInfo.project.name), "large screens only");
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    const box = await page
        .locator("site-search button[data-open-modal]")
        .boundingBox();
    const viewport = page.viewportSize()!;
    expect(box!.width).toBeGreaterThanOrEqual(
        testInfo.project.name === "wide" ? 480 : 400,
    );
    expect(Math.abs(box!.x + box!.width / 2 - viewport.width / 2)).toBeLessThan(
        2,
    );
});

test("the search button is a small square icon on small screens", async ({
    page,
}, testInfo) => {
    test.skip(!stacked.includes(testInfo.project.name), "small screens only");
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    const box = await page
        .locator("site-search button[data-open-modal]")
        .boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(40);
    expect(box!.width).toBeLessThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(40);
});

test("the menu button is a rounded square and not a white circle", async ({
    page,
}, testInfo) => {
    test.skip(!stacked.includes(testInfo.project.name), "small screens only");
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    const button = page.locator(".sl-menu-button");
    await expect(button).toBeVisible();
    const style = await button.evaluate((element) => {
        const computed = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return {
            radius: computed.borderRadius,
            background: computed.backgroundColor,
            width: Math.round(box.width),
            height: Math.round(box.height),
        };
    });
    expect(style.radius).toBe("6px");
    expect(style.background).not.toBe("rgb(255, 255, 255)");
    expect(style.width).toBeGreaterThanOrEqual(40);
    expect(style.height).toBeGreaterThanOrEqual(40);
});

test("the menu opens the sidebar over the whole width and closes again", async ({
    page,
}, testInfo) => {
    test.skip(!stacked.includes(testInfo.project.name), "small screens only");
    await page.goto("teams/captain/", { waitUntil: "networkidle" });
    const drawer = page.locator("#starlight__sidebar");
    await expect(drawer).toBeHidden();

    await page.locator(".sl-menu-button").tap();
    await expect(drawer).toBeVisible();
    const box = await drawer.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 1);
    await expect(page.getByPlaceholder("Filter sidebar")).toBeVisible();

    await page.locator(".sl-menu-button").tap();
    await expect(drawer).toBeHidden();
});

test("sidebar links are big enough to tap on small screens", async ({
    page,
}, testInfo) => {
    test.skip(!stacked.includes(testInfo.project.name), "small screens only");
    await page.goto("teams/captain/", { waitUntil: "networkidle" });
    await page.locator(".sl-menu-button").tap();
    const heights = await page
        .locator("#starlight__sidebar details[open] a")
        .evaluateAll((links) =>
            links.map((link) => link.getBoundingClientRect().height),
        );
    expect(heights.length).toBeGreaterThan(2);
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(36);
});

test("the sidebar filter does not show the slash hint on touch screens", async ({
    page,
}, testInfo) => {
    test.skip(!stacked.includes(testInfo.project.name), "small screens only");
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    await page.locator(".sl-menu-button").tap();
    await expect(page.locator("sidebar-filter kbd")).toBeHidden();
});

test("the page keeps a 16 pixel margin on small screens", async ({
    page,
}, testInfo) => {
    test.skip(!stacked.includes(testInfo.project.name), "small screens only");
    await page.goto("getting-started/concepts/", { waitUntil: "networkidle" });
    const left = await page
        .locator(".sl-markdown-content")
        .evaluate((element) => element.getBoundingClientRect().left);
    expect(left).toBeGreaterThanOrEqual(15);
    expect(left).toBeLessThanOrEqual(17);
});

test("wide tables scroll inside themselves on phones", async ({
    page,
}, testInfo) => {
    test.skip(!phones.includes(testInfo.project.name), "phones only");
    await page.goto("api/authentication/", { waitUntil: "networkidle" });
    const tables = await page
        .locator(".sl-markdown-content table")
        .evaluateAll((all) =>
            all.map((table) => ({
                width: table.getBoundingClientRect().width,
                overflow: getComputedStyle(table).overflowX,
            })),
        );
    const viewport = page.viewportSize()!.width;
    expect(tables.length).toBeGreaterThan(0);
    for (const table of tables) {
        expect(table.width).toBeLessThanOrEqual(viewport);
        expect(table.overflow).toBe("auto");
    }
});

test("code blocks scroll inside themselves on phones", async ({
    page,
}, testInfo) => {
    test.skip(!phones.includes(testInfo.project.name), "phones only");
    await page.goto("api/authentication/", { waitUntil: "networkidle" });
    const viewport = page.viewportSize()!.width;
    const widths = await page
        .locator(".expressive-code pre")
        .evaluateAll((all) =>
            all.map((pre) => pre.getBoundingClientRect().width),
        );
    expect(widths.length).toBeGreaterThan(0);
    for (const width of widths) expect(width).toBeLessThanOrEqual(viewport);
});

test("the header title and buttons fit on one line", async ({ page }) => {
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    const header = await page.locator("header.header").boundingBox();
    expect(header!.height).toBeLessThanOrEqual(56);
    await expect(page.locator("header .site-title")).toBeVisible();
});

test("arrow keys move through the search results and back up", async ({
    page,
}, testInfo) => {
    test.skip(stacked.includes(testInfo.project.name), "needs a keyboard");
    const url = process.env.DOCS_BUILT_URL;
    test.skip(!url, "search only exists in a production build");
    await page.goto(`${url}/getting-started/`, { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    await page.keyboard.type("rate limit");
    await page.locator(".pagefind-ui__result-link").first().waitFor();
    const position = () =>
        page.evaluate(() =>
            [
                document.querySelector(".pagefind-ui__search-input"),
                ...document.querySelectorAll(".pagefind-ui__result-link"),
            ].indexOf(document.activeElement),
        );
    expect(await position()).toBe(0);
    await page.keyboard.press("ArrowDown");
    expect(await position()).toBe(1);
    await page.keyboard.press("ArrowDown");
    expect(await position()).toBe(2);
    await page.keyboard.press("ArrowUp");
    expect(await position()).toBe(1);
    await page.keyboard.press("ArrowUp");
    await expect(page.locator(".pagefind-ui__search-input")).toBeFocused();
});

test("the back to top button appears after scrolling, fills its ring and scrolls up", async ({
    page,
}) => {
    await page.goto("api/teams/", { waitUntil: "networkidle" });
    const button = page.getByRole("button", { name: "Back to top" });
    const ring = () =>
        button
            .locator(".progress")
            .evaluate((circle) =>
                parseFloat(getComputedStyle(circle).strokeDashoffset),
            );

    await expect(button).not.toHaveAttribute("data-visible");
    await page.evaluate(() => window.scrollTo(0, 3000));
    await expect(button).toHaveAttribute("data-visible", "");
    const partway = await ring();
    expect(partway).toBeGreaterThan(0);
    expect(partway).toBeLessThan(1);

    await button.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(button).not.toHaveAttribute("data-visible");
    expect(await ring()).toBe(1);
});
