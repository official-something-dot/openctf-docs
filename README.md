# OpenCTF Docs

Available at: Openctf.no/docs

Documentation for [OpenCTF](https://github.com/official-something-dot/openctf), built with [Starlight](https://starlight.astro.build).

## Develop

```sh
docker compose up --build -V
```

The site is at http://localhost:4321/ and reloads when you save a page. `-V` renews the `node_modules` volume, so keep it after changing `package.json`.

## Build

```sh
docker build --target export --output dist .
```

The static site lands in `dist/`.

## Test

The tests are Playwright tests in `tests/`. With the dev server running, start them in the official Playwright image:

```sh
docker compose --profile test run --rm test
```

They open every page in the sidebar in Chromium at two window widths and check page titles, console errors, the sidebar, images, tables, internal links and anchors, the screenshot zoom and the "On this page" list.

Run a single spec with `docker compose --profile test run --rm test sh -c 'npm ci --silent && npx playwright test tables'`.

## Format

Prettier settings are in `.prettierrc`: four-space indents and 80 columns, the same as the editor setup. Format everything with:

```sh
docker run --rm -v "$PWD":/work -w /work node:24-alpine npx --yes prettier@3.10.1 --write .
```

## Brand

Two brands mirror the app's themes: `betauia` (blue, the default) and `openctf` (violet). Pick one with `const brand` at the top of `astro.config.ts`.

| What    | Where                       |
| ------- | --------------------------- |
| Colours | `src/styles/brand.css`      |
| Logo    | `src/components/Logo.astro` |
| Favicon | `public/favicon.svg`        |

The logo is an inline SVG, so it takes its colours from the brand variables. The favicon is Starlight's default.
