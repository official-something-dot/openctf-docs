import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import starlightImageZoom from "starlight-image-zoom";

import { expressiveCode } from "./ec-options";

const brand = "betauia";

const sections: [string, string][] = [
    ["Getting started", "getting-started"],
    ["Challenges", "challenges"],
    ["Teams", "teams"],
    ["Scoreboard", "scoreboard"],
    ["Accounts", "accounts"],
    ["Interface", "interface"],
    ["Administration", "administration"],
    ["API", "api"],
    ["Reference", "reference"],
    ["Contributing", "contributing"],
];

export default defineConfig({
    site: "https://openctf.no",
    devToolbar: { enabled: false },
    redirects: {
        "/": "/getting-started/",
        "/getting-started/first-event/": "/administration/run-an-event/",
        "/contributing/database/": "/contributing/backend/database/",
    },
    vite: {
        server: {
            watch: {
                usePolling: true,
                interval: 500,
                ignored: ["**/node_modules/**", "**/.git/**", "**/dist/**"],
            },
        },
    },
    integrations: [
        starlight({
            title: "OpenCTF Docs",
            lastUpdated: true,
            description:
                "Host and run Capture the Flag competitions with OpenCTF.",
            head: [
                {
                    tag: "script",
                    content: `document.documentElement.dataset.brand = '${brand}';`,
                },
            ],
            customCss: [
                "./src/styles/brand.css",
                "./src/styles/theme/tokens.css",
                "./src/styles/theme/base.css",
                "./src/styles/theme/header.css",
                "./src/styles/theme/search.css",
                "./src/styles/theme/navigation.css",
                "./src/styles/theme/content.css",
                "./src/styles/theme/tables.css",
                "./src/styles/theme/media.css",
                "./src/styles/theme/blocks.css",
                "./src/styles/theme/components.css",
                "./src/styles/theme/code.css",
                "./src/styles/theme/mobile.css",
            ],
            plugins: [starlightImageZoom({ showCaptions: false })],
            components: {
                Sidebar: "./src/components/Sidebar.astro",
                SiteTitle: "./src/components/SiteTitle.astro",
                Search: "./src/components/SearchBox.astro",
                PageTitle: "./src/components/PageTitle.astro",
                Footer: "./src/components/Footer.astro",
                LastUpdated: "./src/components/NoLastUpdated.astro",
                TableOfContents: "./src/components/TableOfContents.astro",
            },
            expressiveCode,
            markdown: { headingLinks: false },
            social: [
                {
                    icon: "github",
                    label: "GitHub",
                    href: "https://github.com/official-something-dot/openctf",
                },
            ],
            sidebar: sections.map(([label, directory]) => ({
                label,
                items:
                    directory === "contributing"
                        ? [
                              { slug: "contributing" },
                              {
                                  label: "Frontend",
                                  items: [
                                      {
                                          autogenerate: {
                                              directory:
                                                  "contributing/frontend",
                                          },
                                      },
                                  ],
                              },
                              {
                                  label: "Backend",
                                  items: [
                                      {
                                          autogenerate: {
                                              directory: "contributing/backend",
                                          },
                                      },
                                  ],
                              },
                          ]
                        : [{ autogenerate: { directory } }],
            })),
        }),
    ],
});
