import { expect, test } from "@playwright/test";
import { pages } from "./pages";

for (const path of pages) {
    test(`every internal link on ${path} resolves`, async ({
        page,
        request,
    }) => {
        await page.goto(path);
        const origin = new URL(page.url()).origin;
        const hrefs = await page.evaluate(() =>
            [
                ...document.querySelectorAll<HTMLAnchorElement>(
                    "main a[href], .groups a[href]",
                ),
            ].map((a) => a.href),
        );

        const targets = [
            ...new Set(hrefs.filter((href) => href.startsWith(origin))),
        ];
        const missing: string[] = [];

        for (const href of targets) {
            const url = new URL(href);
            const response = await request.get(url.origin + url.pathname);
            if (!response.ok()) {
                missing.push(`${href} answered ${response.status()}`);
                continue;
            }
            if (url.hash.length > 1) {
                const id = decodeURIComponent(url.hash.slice(1));
                if (!(await response.text()).includes(`id="${id}"`))
                    missing.push(`${href} has no #${id}`);
            }
        }

        expect(missing).toEqual([]);
    });
}
