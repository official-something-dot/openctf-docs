import path from "node:path";
import {
    test,
    type Browser,
    type BrowserContext,
    type Locator,
    type Page,
} from "@playwright/test";

const BASE = process.env.OCTF_URL ?? "http://localhost:4000";
const OUT = process.env.OCTF_SHOTS ?? "/screenshots";
const PASSWORD = process.env.OCTF_PASS ?? "";
const PLAYER = process.env.OCTF_PLAYER ?? "heidi_ctf";
const ADMIN = process.env.OCTF_ADMIN ?? "dev_admin";

const RULES = `Welcome to the CTF. Read this once, then go solve things.

1. Play fair
   Work with your own team only. Do not share flags or hints with other teams.

2. Hands off the infrastructure
   Attack the challenges, never the platform, the scoreboard or other players.
   No denial of service, no scanning of the event network.

3. Flags
   Flags look like CTF{...}. Submit them on the challenges page. A solve counts
   for your whole team, and each challenge can be solved once per team.

4. Teams
   Teams have up to 5 players. Create a team or join one with an invite code
   before you start solving.

5. Scoring
   Every challenge has a fixed number of points. Ties are broken by whoever
   reached the score first.

6. Problems
   If something is broken, tell an organiser. Do not try to work around it.

Good luck and have fun.`;

test.describe.configure({ mode: "serial" });

let player: BrowserContext;
let admin: BrowserContext;
let visitor: BrowserContext;

const context = async (browser: Browser, username?: string) => {
    const created = await browser.newContext({
        baseURL: BASE,
        viewport: { width: 1552, height: 1209 },
        deviceScaleFactor: 2,
    });
    if (username) {
        const response = await created.request.post("/api/auth/login", {
            data: { username, password: PASSWORD },
        });
        if (!response.ok()) throw new Error(`Could not sign in as ${username}`);
    }
    return created;
};

test.beforeAll(async ({ browser }) => {
    if (!PASSWORD) throw new Error("Set OCTF_PASS to the seed password");
    player = await context(browser, PLAYER);
    admin = await context(browser, ADMIN);
    visitor = await context(browser);
    await admin.request.put("/api/admin/settings", { data: { rules: RULES } });
});

test.afterAll(async () => {
    await Promise.all([player.close(), admin.close(), visitor.close()]);
});

const open = async (browserContext: BrowserContext, route: string) => {
    const page = await browserContext.newPage();
    await page.route("**/api/live", (request) => request.abort());
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    await page.addStyleTag({
        content:
            "html { scrollbar-gutter: auto !important; } html::-webkit-scrollbar { display: none; }",
    });
    await page.waitForTimeout(700);
    return page;
};

const file = (name: string) => path.join(OUT, `${name}.png`);

const area = (
    page: Page,
    name: string,
    [x, y, width, height]: [number, number, number, number],
) => page.screenshot({ path: file(name), clip: { x, y, width, height } });

const element = async (page: Page, name: string, target: Locator) => {
    await target.evaluate((node) => node.setAttribute("data-capture", ""));
    await page.addStyleTag({
        content: `
            html, body { background: transparent !important; }
            body * { visibility: hidden !important; }
            [data-capture], [data-capture] * { visibility: visible !important; }
            ::backdrop { background: transparent !important; backdrop-filter: none !important; }
        `,
    });
    await target.screenshot({ path: file(name), omitBackground: true });
};

const found = <T>(value: T | undefined, what: string): T => {
    if (value === undefined) {
        throw new Error(`Not found in the running app's data: ${what}`);
    }
    return value;
};

const visit = async (
    who: BrowserContext,
    route: string,
    shoot: (page: Page) => Promise<unknown>,
) => {
    const page = await open(who, route);
    await shoot(page);
    await page.close();
};

test("challenges", () =>
    visit(player, "/challenges", async (page) => {
        await area(page, "challenges/overview", [0, 0, 1552, 760]);
        await area(page, "challenges/list", [240, 84, 1300, 471]);
        await page.getByPlaceholder("Search challenges...").fill("st");
        await page.waitForTimeout(900);
        await area(page, "challenges/search-in-action", [240, 244, 1300, 520]);
    }));

test("challenge filters", async () => {
    const filters = (route: string, name: string) =>
        visit(player, route, async (page) => {
            await page.getByLabel("Filters").click();
            await page.waitForTimeout(300);
            await area(page, name, [240, 240, 480, 800]);
        });
    await filters("/challenges", "challenges/filtering");
    await filters(
        "/challenges?diff=easy&status=unsolved",
        "challenges/filtering-in-action",
    );
});

test("challenge popups", async () => {
    const challenges = await (
        await player.request.get("/api/challenges")
    ).json();
    const idOf = (title: string): string =>
        found(
            challenges.find((item: { title: string }) => item.title === title),
            `challenge "${title}"`,
        ).id;
    for (const [title, tab, name] of [
        ["SSRF Descent", "", "challenges/popup"],
        ["SQL Safari", "", "challenges/popup-solved"],
        ["Hello World", "&tab=solves", "challenges/popup-solves"],
    ]) {
        await visit(player, `/challenges?open=${idOf(title)}${tab}`, (page) =>
            element(page, name, page.getByRole("dialog")),
        );
    }
});

test("loading skeleton", () =>
    visit(player, "/challenges", async (page) => {
        await page.locator("nav a[href='/rules']").click();
        await page.waitForURL(/rules/);
        await page.route("**/api/**", async (route) => {
            if (route.request().url().includes("/api/live"))
                return route.abort();
            await new Promise((resolve) => setTimeout(resolve, 3000));
            return route.continue();
        });
        await page.locator("nav a[href='/challenges']").first().click();
        await page.getByRole("status").filter({ hasText: "Loading" }).waitFor();
        await page.waitForTimeout(700);
        await area(page, "challenges/loading-skeleton", [0, 70, 1552, 560]);
    }));

const palette = (
    who: BrowserContext,
    name: string,
    act?: (page: Page, input: Locator) => Promise<unknown>,
) =>
    visit(who, "/scoreboard", async (page) => {
        await page.keyboard.press("Control+k");
        const input = page.getByPlaceholder(
            "Search challenges, teams and pages...",
        );
        await input.waitFor();
        await page.waitForTimeout(500);
        await act?.(page, input);
        await element(page, `command-palette/${name}`, page.locator("dialog"));
    });

const openActions = async (page: Page, input: Locator, text: string) => {
    await input.fill(text);
    await page.waitForTimeout(300);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
};

test("command palette", async () => {
    await palette(player, "overview");
    await palette(player, "in-action", async (page, input) => {
        await input.fill("unsolved crypto");
        await page.waitForTimeout(500);
    });
    const [first] = await (await player.request.get("/api/challenges")).json();
    await palette(player, "challenge-actions", (page, input) =>
        openActions(page, input, first.title),
    );
});

test("command palette for admins", async () => {
    const [team] = await (
        await admin.request.get("/api/admin/teams?limit=1")
    ).json();
    await palette(admin, "team-actions", (page, input) =>
        openActions(page, input, team.name),
    );
    await palette(admin, "rename-team", async (page, input) => {
        await openActions(page, input, team.name);
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Tab");
        await page.waitForTimeout(300);
    });
});

test("home, rules and account", async () => {
    await visit(player, "/", (page) =>
        area(page, "site/home", [24, 96, 1504, 920]),
    );
    await visit(player, "/rules", (page) =>
        area(page, "site/rules", [236, 84, 1080, 590]),
    );
    await visit(player, "/account", (page) =>
        area(page, "accounts/account", [23, 92, 1506, 523]),
    );
});

test("sign in and register", async () => {
    for (const name of ["login", "register"]) {
        await visit(visitor, `/${name}`, (page) =>
            element(page, `accounts/${name}`, page.locator(".card").first()),
        );
    }
});

test("teams", async () => {
    await visit(player, "/teams", (page) =>
        area(page, "teams/list", [30, 104, 1490, 880]),
    );
    await visit(player, "/teams/scout", (page) =>
        area(page, "teams/scouting", [490, 104, 1040, 600]),
    );
    const players = await (
        await player.request.get("/api/scoreboard/players?limit=1000")
    ).json();
    const { id } = found(
        players.find(
            (item: { username: string }) => item.username === "planet_1",
        ),
        'player "planet_1"',
    );
    await visit(player, `/teams?member=${id}`, (page) =>
        area(page, "teams/player-profile", [0, 64, 1552, 726]),
    );
});

test("scoreboard", async () => {
    await visit(player, "/scoreboard", (page) =>
        area(page, "scoreboard/overview", [0, 0, 1552, 1209]),
    );
    await visit(player, "/scoreboard?tv", (page) =>
        area(page, "scoreboard/projector", [0, 0, 1552, 1209]),
    );
    await visit(player, "/scoreboard", async (page) => {
        await page.mouse.move(845, 450);
        await page.waitForTimeout(500);
        await element(
            page,
            "scoreboard/chart-tooltip",
            page.locator(".card").first(),
        );
    });
    await visit(player, "/scoreboard", async (page) => {
        const chart = page.locator(".card").first();
        await chart.getByText("Alpha Squad", { exact: true }).hover();
        await page.waitForTimeout(500);
        await element(page, "scoreboard/chart-legend", chart);
    });
});

test("admin", async () => {
    await visit(admin, "/admin/settings", async (page) => {
        await area(page, "admin/settings", [24, 176, 1504, 730]);
        await element(page, "admin/settings-form", page.locator("form.card"));
    });
    await visit(admin, "/admin/settings", async (page) => {
        await page.getByText("Appearance", { exact: true }).click();
        await page.waitForTimeout(500);
        await area(page, "admin/settings-appearance", [30, 740, 610, 300]);
    });
    await visit(admin, "/admin/teams", async (page) => {
        await area(page, "admin/overview", [0, 0, 820, 150]);
        await area(page, "admin/teams", [24, 158, 1504, 404]);
        for (const filter of ["Hidden", "Banned"]) {
            await page
                .getByRole("button", { name: filter, exact: true })
                .click();
            await page.waitForTimeout(400);
            await area(
                page,
                `admin/teams-${filter.toLowerCase()}`,
                [24, 158, 1504, 404],
            );
        }
    });
    await visit(admin, "/admin/challenges", (page) =>
        area(page, "admin/challenges", [24, 150, 1504, 466]),
    );
});
