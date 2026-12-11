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
    const zoomedImage = dialog.locator("img, svg.snippet");
    await expect(zoomedImage).toHaveCSS("transform", "none");
    const opened = await zoomedImage.evaluate(
        (img: HTMLImageElement) => img.getBoundingClientRect().width,
    );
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
        .locator("img, svg.snippet")
        .evaluate(async (element) => {
            const shown = element.getBoundingClientRect().width;
            if (element instanceof SVGElement) {
                const view = (element as SVGSVGElement).viewBox.baseVal;
                const source = element.querySelector("image")!;
                const img = new Image();
                img.src = source.href.baseVal;
                await img.decode();
                return {
                    natural: (img.naturalWidth / 1552) * view.width,
                    shown,
                };
            }
            const img = element as HTMLImageElement;
            img.loading = "eager";
            await img.decode();
            return { natural: img.naturalWidth, shown };
        });
    const box = await frame.boundingBox();
    expect(box!.width).toBeGreaterThan(400);
    expect(image.natural).toBeGreaterThanOrEqual(image.shown);
});

test("zooming a cropped screenshot shows only the cropped area", async ({
    page,
}) => {
    await page.goto("challenges/browse-and-filter/", {
        waitUntil: "networkidle",
    });
    const frame = page.locator(".shot .frame.cropped").first();
    await frame.scrollIntoViewIfNeeded();
    const ratio = await frame.evaluate(
        (element) =>
            element.getBoundingClientRect().width /
            element.getBoundingClientRect().height,
    );
    await frame.click();
    const zoomed = page.locator("dialog[open] svg.snippet");
    await expect(page.locator("dialog[open] svg.snippet")).toHaveCount(1);
    await expect(zoomed).toHaveCSS("transform", "none");
    const box = await zoomed.boundingBox();
    expect(Math.abs(box!.width / box!.height - ratio)).toBeLessThan(0.05);
});

test("the first screenshot on the overview zooms to the full image", async ({
    page,
}) => {
    await page.goto("getting-started/", { waitUntil: "networkidle" });
    const frame = page.locator(".shot .frame").first();
    await frame.scrollIntoViewIfNeeded();
    await frame.click();
    await expect(page.locator("dialog[open] img")).toHaveCount(1);
    await expect(page.locator("dialog[open] svg.snippet")).toHaveCount(0);
});
