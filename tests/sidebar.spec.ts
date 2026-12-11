import { expect, test } from "@playwright/test";
import { pages } from "./pages";

const visibleLinks = (page: import("@playwright/test").Page) =>
    page.locator(".groups li:not([data-hidden]) a");

test.describe("filter", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("getting-started/", { waitUntil: "networkidle" });
    });

    test("shows a filter box with a slash hint", async ({ page }) => {
        const input = page.getByPlaceholder("Filter sidebar");
        await expect(input).toBeVisible();
        await expect(page.locator("sidebar-filter kbd")).toHaveText("/");
    });

    test("pressing / focuses the filter from anywhere on the page", async ({
        page,
    }) => {
        await page.locator("h1").click();
        await page.keyboard.press("/");
        await expect(page.getByPlaceholder("Filter sidebar")).toBeFocused();
    });

    test("typing narrows the list to matching pages and hides empty groups", async ({
        page,
    }) => {
        await page.getByPlaceholder("Filter sidebar").fill("captain");
        await expect(visibleLinks(page)).toHaveText(["Captain tools"]);
        await expect(
            page.locator(".groups .group:not([data-hidden])"),
        ).toHaveCount(1);
    });

    test("matching a group name shows the whole group", async ({ page }) => {
        await page.getByPlaceholder("Filter sidebar").fill("scoreboard");
        await expect(
            page.locator(".groups .group:not([data-hidden])"),
        ).toHaveCount(2);
        const labels = await visibleLinks(page).allTextContents();
        expect(labels).toContain("Projector view");
        expect(labels).toContain("Scoreboard");
    });

    test("shows a message when nothing matches", async ({ page }) => {
        await page.getByPlaceholder("Filter sidebar").fill("zzzzzz");
        await expect(visibleLinks(page)).toHaveCount(0);
        await expect(page.getByText("No matching pages")).toBeVisible();
    });

    test("Escape clears the filter, restores every page and leaves the box", async ({
        page,
    }) => {
        const input = page.getByPlaceholder("Filter sidebar");
        await input.fill("api");
        await expect(visibleLinks(page).first()).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(input).toHaveValue("");
        await expect(input).not.toBeFocused();
        await expect(visibleLinks(page)).toHaveCount(pages.length);
        await expect(page.getByText("No matching pages")).toBeHidden();
    });

    test("the filter box stays in view while the list scrolls", async ({
        page,
    }) => {
        const input = page.getByPlaceholder("Filter sidebar");
        const before = await input.boundingBox();
        await page
            .locator(".sidebar-pane")
            .evaluate((pane) => (pane.scrollTop = pane.scrollHeight));
        await page.waitForTimeout(100);
        const after = await input.boundingBox();
        expect(after!.y).toBe(before!.y);
    });
});

test("the sidebar keeps its scroll position when a page is opened, with no jump on the way", async ({
    page,
}, testInfo) => {
    test.skip(testInfo.project.name !== "wide", "one window size is enough");

    await page.addInitScript(() => {
        const frames: number[] = [];
        (window as unknown as { __frames: number[] }).__frames = frames;
        const start = performance.now();
        const tick = () => {
            const pane = document.querySelector(".sidebar-pane");
            if (pane) frames.push(Math.round(pane.scrollTop));
            if (performance.now() - start < 1000) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });

    await page.goto("getting-started/", { waitUntil: "networkidle" });
    await page
        .locator(".groups details")
        .evaluateAll((groups) =>
            groups.forEach(
                (group) => ((group as HTMLDetailsElement).open = true),
            ),
        );
    await page
        .locator(".sidebar-pane")
        .evaluate((pane) => (pane.scrollTop = pane.scrollHeight));
    const scrolled = await page
        .locator(".sidebar-pane")
        .evaluate((pane) => pane.scrollTop);
    expect(scrolled).toBeGreaterThan(0);

    await page.locator('.groups a[href="/reference/roadmap/"]').click();
    await page.waitForURL(/reference\/roadmap/);
    await page.waitForTimeout(1100);

    const frames = await page.evaluate(
        () => (window as unknown as { __frames: number[] }).__frames,
    );
    expect(frames.length).toBeGreaterThan(5);
    expect([...new Set(frames)]).toEqual([scrolled]);
});

test("the sidebar scrolls the current page into view when you arrive directly", async ({
    page,
}, testInfo) => {
    test.skip(testInfo.project.name !== "wide", "one window size is enough");

    await page.goto("reference/roadmap/", { waitUntil: "networkidle" });
    await expect(
        page.locator('.groups a[aria-current="page"]'),
    ).toBeInViewport();
});

test.describe("collapsing", () => {
    test("only the group of the current page is open on a first visit", async ({
        page,
    }) => {
        await page.goto("teams/captain/", { waitUntil: "networkidle" });
        await expect(page.locator(".groups details[open]")).toHaveCount(1);
        await expect(
            page.locator('.groups details[open] a[aria-current="page"]'),
        ).toHaveCount(1);
    });

    test("clicking a group name opens and closes it", async ({ page }) => {
        await page.goto("teams/captain/", { waitUntil: "networkidle" });
        const group = page.locator(".groups details", {
            has: page.locator("summary", { hasText: "Scoreboard" }),
        });
        await expect(group).not.toHaveAttribute("open", "");
        await group.locator("summary").click();
        await expect(group).toHaveAttribute("open", "");
        await group.locator("summary").click();
        await expect(group).not.toHaveAttribute("open", "");
    });

    test("groups you opened stay open on the next page", async ({ page }) => {
        await page.goto("teams/captain/", { waitUntil: "networkidle" });
        const group = page.locator(".groups details", {
            has: page.locator("summary", { hasText: "Scoreboard" }),
        });
        await group.locator("summary").click();
        await page.locator('.groups a[href="/teams/scout/"]').click();
        await page.waitForURL(/teams\/scout/);
        await expect(group).toHaveAttribute("open", "");
    });

    test("filtering opens a collapsed group and clearing closes it again", async ({
        page,
    }) => {
        await page.goto("teams/captain/", { waitUntil: "networkidle" });
        const group = page.locator(".groups details", {
            has: page.locator("summary", { hasText: "Scoreboard" }),
        });
        await expect(group).not.toHaveAttribute("open", "");
        await page.getByPlaceholder("Filter sidebar").fill("projector");
        await expect(group).toHaveAttribute("open", "");
        await page.keyboard.press("Escape");
        await expect(group).not.toHaveAttribute("open", "");
    });
});
