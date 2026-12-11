type SavedState = { open: boolean[]; scroll: number };

(() => {
    const script = document.currentScript as HTMLScriptElement;
    const host = script.previousElementSibling as HTMLElement;

    let found = host.parentElement;
    while (found && !/auto|scroll/.test(getComputedStyle(found).overflowY)) {
        found = found.parentElement;
    }
    if (!found) return;
    const scroller = found;

    const groups = [
        ...host.querySelectorAll<HTMLDetailsElement>("details.group"),
    ];
    const input = host.querySelector("input");

    const saved = ((): SavedState | null => {
        try {
            return JSON.parse(
                sessionStorage.getItem("openctf-sidebar") || "null",
            );
        } catch {
            return null;
        }
    })();
    if (saved?.open?.length === groups.length) {
        groups.forEach((group, index) => {
            group.open = !!saved.open[index];
        });
    }

    const current = host.querySelector<HTMLElement>('a[aria-current="page"]');
    const currentGroup = current?.closest("details");
    if (currentGroup) currentGroup.open = true;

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
                "openctf-sidebar",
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
