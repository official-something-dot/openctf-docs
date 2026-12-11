type Toc = HTMLElement & { current: HTMLAnchorElement };

const tocs = () =>
    document.querySelectorAll<Toc>("starlight-toc, mobile-starlight-toc");

let pinned: string | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

const atBottom = () => {
    const page = document.documentElement;
    const room = page.scrollHeight - page.clientHeight;
    return room > 0 && page.scrollTop >= room - 2;
};

const markBottom = () => {
    if (!atBottom()) return;
    for (const toc of tocs()) {
        const links = [...toc.querySelectorAll("a")];
        const target =
            links.find((link) => link.hash === pinned) ?? links.at(-1);
        if (target) toc.current = target;
    }
};

window.addEventListener(
    "scroll",
    () => {
        markBottom();
        clearTimeout(timer);
        timer = setTimeout(markBottom, 150);
    },
    { passive: true },
);

document.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(
        "starlight-toc a, mobile-starlight-toc a",
    );
    if (link) pinned = link.hash;
});

for (const type of ["wheel", "touchmove", "keydown"]) {
    window.addEventListener(type, () => (pinned = undefined), {
        passive: true,
    });
}

setTimeout(markBottom, 300);
