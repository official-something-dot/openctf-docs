const site = process.env.DOCS_URL ?? "http://localhost:4321";

async function sidebarPaths() {
    const html = await (await fetch(`${site}/getting-started/`)).text();
    const start = html.indexOf('class="groups"');
    const groups = html.slice(start, html.indexOf("</sidebar-filter>", start));
    const hrefs = [...groups.matchAll(/href="(\/[^"]+)"/g)].map(
        (match) => match[1],
    );
    return [...new Set(hrefs)].map((href) => href.replace(/^\//, ""));
}

export const pages = await sidebarPaths();
