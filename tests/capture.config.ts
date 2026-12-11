import { defineConfig } from "@playwright/test";

export default defineConfig({
    testDir: ".",
    testMatch: /capture\.shots\.ts/,
    outputDir: "/tmp/capture-results",
    workers: 1,
    reporter: [["list"]],
    use: {
        baseURL: process.env.OCTF_URL ?? "http://localhost:4000",
        viewport: { width: 1552, height: 1209 },
        deviceScaleFactor: 2,
    },
});
