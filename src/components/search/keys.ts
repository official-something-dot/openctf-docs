const input = () =>
    document.querySelector<HTMLInputElement>(
        "dialog[open] .pagefind-ui__search-input",
    );

const items = () => {
    const field = input();
    if (!field) return [];
    const links = document.querySelectorAll<HTMLElement>(
        "dialog[open] .pagefind-ui__result-link",
    );
    return [field, ...links];
};

document.addEventListener(
    "keydown",
    (event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const all = items();
        if (all.length === 0) return;
        const current = all.indexOf(document.activeElement as HTMLElement);
        if (current === -1) return;
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next = Math.min(Math.max(current + step, 0), all.length - 1);
        all[next].focus();
        all[next].scrollIntoView({ block: "nearest" });
    },
    true,
);

document.addEventListener(
    "keydown",
    (event) => {
        const field = input();
        if (!field || document.activeElement === field) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const typing = event.key.length === 1 || event.key === "Backspace";
        if (!typing || !document.activeElement?.closest("dialog[open]")) return;
        field.focus();
    },
    true,
);
