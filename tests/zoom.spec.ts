import { expect, test } from "@playwright/test";

test("clicking a screenshot opens it full size and Escape closes it", async ({
    page,
}) => {
    await page.goto("challenges/browse-and-filter/", {
        waitUntil: "networkidle",
    });
    const frame = page.locator(".shot .frame").first();
    await frame.scrollIntoViewIfNeeded();
    await frame.click();

    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("img")).toHaveCSS("transform", "none");
    const opened = await dialog
        .locator("img")
        .evaluate((img: HTMLImageElement) => img.getBoundingClientRect().width);
    const small = await frame.boundingBox();
    expect(opened).toBeGreaterThan(small!.width);

    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("a cropped screenshot is sharp at the size it is shown", async ({
    page,
}) => {
    await page.goto("challenges/browse-and-filter/");
    const frame = page.locator(".shot .frame.cropped").first();
    await frame.scrollIntoViewIfNeeded();
    const image = await frame
        .locator("img")
        .evaluate(async (img: HTMLImageElement) => {
            img.loading = "eager";
            await img.decode();
            return {
                natural: img.naturalWidth,
                shown: img.getBoundingClientRect().width,
            };
        });
    const box = await frame.boundingBox();
    expect(box!.width).toBeGreaterThan(400);
    expect(image.natural).toBeGreaterThanOrEqual(image.shown);
});
