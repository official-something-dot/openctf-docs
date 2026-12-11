import type { APIRoute, InferGetStaticPropsType } from "astro";
import { getCollection } from "astro:content";

const attr = (source: string, name: string) =>
    source.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "";

const dedent = (text: string) => {
    const lines = text.replace(/^\n+|\s+$/g, "").split("\n");
    const indent = Math.min(
        ...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)),
    );
    return lines.map((line) => line.slice(indent)).join("\n");
};

const pair = (name: string) =>
    new RegExp(`<${name}\\b([^>]*)>([\\s\\S]*?)</${name}>`, "g");
const single = (name: string) => new RegExp(`<${name}\\b[\\s\\S]*?/>`, "g");

const rules: [RegExp, (...match: string[]) => string][] = [
    [/^import[\s\S]*?from\s+["'][^"']+["'];?\n/gm, () => ""],
    [
        pair("(?:CardGrid|ShotRow|Tabs)"),
        (_, __, inner) => `\n${dedent(inner)}\n`,
    ],
    [single("RequestFlow"), () => ""],
    [
        single("Shot"),
        (tag) => {
            const text = attr(tag, "caption") || attr(tag, "alt");
            return text && `*${text}*`;
        },
    ],
    [
        single("Endpoint"),
        (tag) =>
            `**${attr(tag, "method")}** \`${attr(tag, "path")}\` (${attr(tag, "who")})`,
    ],
    [
        single("LinkCard"),
        (tag) =>
            `- [${attr(tag, "title")}](${attr(tag, "href")}): ${attr(tag, "description")}`,
    ],
    [
        pair("Aside"),
        (_, a, inner) =>
            `${`**${attr(a, "title") || attr(a, "type")}**\n\n${dedent(inner)}`
                .replace(/^(?=.)/gm, "> ")
                .replace(/^$/gm, ">")}\n`,
    ],
    [
        pair("Card"),
        (_, a, inner) => `**${attr(a, "title")}**\n\n${dedent(inner)}\n`,
    ],
    [
        pair("TabItem"),
        (_, a, inner) => `**${attr(a, "label")}**\n\n${dedent(inner)}\n`,
    ],
    [
        /^[ \t]*<\/?(?:Steps|CardGrid|ShotRow|Tabs|FileTree)\b[^>]*>[ \t]*\n/gm,
        () => "",
    ],
    [/\n{3,}/g, () => "\n\n"],
];

const importedNames = (body: string) =>
    [...body.matchAll(/^import\s+(?:\{([^}]*)\}|(\w+))\s+from/gm)].flatMap(
        ([, names, single]) =>
            (names ?? single).split(",").map((name) => name.trim()),
    );

export const getStaticPaths = async () =>
    (await getCollection("docs")).map(({ id, data, body }) => ({
        params: { slug: id.replace(/\/?index$/, "") || undefined },
        props: { id, title: data.title, body: body ?? "" },
    }));

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({
    props: { id, title, body },
}) => {
    const text = rules.reduce(
        (result, [pattern, render]) => result.replace(pattern, render),
        body,
    );
    const unconverted = importedNames(body).find((name) =>
        new RegExp(`</?${name}\\b`).test(text),
    );
    if (unconverted) {
        throw new Error(
            `Markdown export of "${id}" still contains <${unconverted}>: add a rule for it in index.md.ts`,
        );
    }
    return new Response(`# ${title}\n\n${text.trim()}\n`, {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
};
