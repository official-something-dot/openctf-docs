import { defineConfig } from "@playwright/test";

const site = process.env.DOCS_URL ?? "http://localhost:4321";
const layoutOnly = /layout\.spec\.ts/;

export default defineConfig({
    testDir: ".",
    testMatch: /.*\.spec\.ts/,
    outputDir: "/tmp/test-results",
    fullyParallel: true,
    retries: process.env.CI ? 1 : 0,
    reporter: [["list"]],
    use: { baseURL: `${site}/` },
    projects: [
        { name: "wide", use: { viewport: { width: 1440, height: 900 } } },
        { name: "narrow", use: { viewport: { width: 1100, height: 800 } } },
        {
            name: "tablet",
            testMatch: layoutOnly,
            use: {
                viewport: { width: 768, height: 1024 },
                hasTouch: true,
                isMobile: true,
            },
        },
        {
            name: "phone",
            testMatch: layoutOnly,
            use: {
                viewport: { width: 390, height: 844 },
                hasTouch: true,
                isMobile: true,
                deviceScaleFactor: 2,
            },
        },
        {
            name: "small-phone",
            testMatch: layoutOnly,
            use: {
                viewport: { width: 360, height: 640 },
                hasTouch: true,
                isMobile: true,
                deviceScaleFactor: 2,
            },
        },
    ],
});
