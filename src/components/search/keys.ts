const results = () => [
    ...document.querySelectorAll<HTMLElement>(
        "dialog[open] :is(.pagefind-ui__search-input, .pagefind-ui__result-link)",
    ),
];

document.addEventListener(
    "keydown",
    (event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const all = results();
        const current = all.indexOf(document.activeElement as HTMLElement);
        if (current === -1) return;
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next = all[Math.min(Math.max(current + step, 0), all.length - 1)];
        next.focus();
        next.scrollIntoView({ block: "nearest" });
    },
    true,
);

document.addEventListener(
    "keydown",
    (event) => {
        const field = document.querySelector<HTMLInputElement>(
            "dialog[open] .pagefind-ui__search-input",
        );
        if (!field || document.activeElement === field) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const typing = event.key.length === 1 || event.key === "Backspace";
        if (typing && document.activeElement?.closest("dialog[open]"))
            field.focus();
    },
    true,
);
