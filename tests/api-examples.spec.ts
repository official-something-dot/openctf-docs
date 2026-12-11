import { expect, test } from "@playwright/test";
import { pages } from "./pages";

const apiPages = pages.filter((path) => path.startsWith("api/"));
const pagesWithExamples = [
    "api/",
    "api/authentication/",
    "api/challenges/",
    "api/teams/",
];
const placeholders = [
    "TEAM_ID",
    "USER_ID",
    "INVITE_CODE",
    "YOUR_PASSWORD",
    "PASSWORD",
    "CHALLENGE_ID",
];

for (const path of apiPages) {
    test(`the code blocks on ${path} have no bare placeholders`, async ({
        page,
    }) => {
        await page.goto(path);
        const code = (await page.locator("pre code").allTextContents()).join(
            "\n",
        );
        for (const token of placeholders) expect(code).not.toContain(token);
    });
}

for (const path of pagesWithExamples) {
    test(`${path} highlights the parts to change and says what to replace`, async ({
        page,
    }) => {
        await page.goto(path);
        await expect(page.locator("pre code mark").first()).toBeAttached();

        const unexplained = await page.evaluate(() =>
            [...document.querySelectorAll(".expressive-code")]
                .filter((block) => block.querySelector("mark"))
                .filter(
                    (block) =>
                        !/highlighted/i.test(
                            block.previousElementSibling?.textContent ?? "",
                        ),
                )
                .map((block) => block.textContent?.slice(0, 60)),
        );
        expect(unexplained).toEqual([]);
    });
}

test("the overview says which address the examples use", async ({ page }) => {
    await page.goto("api/");
    await expect(
        page.getByText("The examples use http://localhost:8000"),
    ).toBeVisible();
});
