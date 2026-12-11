import { defineConfig } from "@playwright/test";

const site = process.env.DOCS_URL ?? "http://localhost:4321";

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
    ],
});
