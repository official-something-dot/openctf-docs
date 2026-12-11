type Saved = { open: boolean[]; scroll: number };

(() => {
    const host = document.currentScript?.previousElementSibling;
    if (!(host instanceof HTMLElement)) return;

    let pane = host.parentElement;
    while (pane && !/auto|scroll/.test(getComputedStyle(pane).overflowY)) {
        pane = pane.parentElement;
    }
    if (!pane) return;
    const scroller = pane;

    const groups = [
        ...host.querySelectorAll<HTMLDetailsElement>("details.group"),
    ];
    const input = host.querySelector("input");
    const key = "openctf-sidebar";

    let saved: Saved | null = null;
    try {
        saved = JSON.parse(sessionStorage.getItem(key) || "null");
    } catch {}
    if (saved?.open?.length === groups.length) {
        groups.forEach((group, index) => {
            group.open = !!saved?.open[index];
        });
    }

    const current = host.querySelector("a[aria-current='page']");
    for (
        let group = current?.closest("details");
        group;
        group = group.parentElement?.closest("details")
    ) {
        group.open = true;
    }

    if (saved) scroller.scrollTop = saved.scroll;
    if (current) {
        const box = scroller.getBoundingClientRect();
        const rect = current.getBoundingClientRect();
        if (rect.top < box.top || rect.bottom > box.bottom) {
            scroller.scrollTop +=
                rect.top - box.top - box.height / 2 + rect.height / 2;
        }
    }

    const save = () => {
        if (input?.value) return;
        try {
            sessionStorage.setItem(
                key,
                JSON.stringify({
                    open: groups.map((group) => group.open),
                    scroll: scroller.scrollTop,
                }),
            );
        } catch {}
    };
    groups.forEach((group) => group.addEventListener("toggle", save));
    scroller.addEventListener("scroll", save, { passive: true });
    addEventListener("pagehide", save);
})();
