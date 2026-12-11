import type { StarlightExpressiveCodeOptions } from "@astrojs/starlight/expressive-code";

export const expressiveCode: StarlightExpressiveCodeOptions = {
    themes: ["github-dark"],
    useStarlightDarkModeSwitch: false,
    defaultProps: { frame: "none" },
    styleOverrides: {
        borderWidth: "0px",
        borderRadius: "0.5rem",
        codeBackground: "var(--background-color)",
        codeFontSize: "0.8125rem",
        frames: { frameBoxShadowCssValue: "none" },
    },
};
