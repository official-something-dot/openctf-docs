class SidebarFilter extends HTMLElement {
    connectedCallback() {
        const input = this.querySelector("input") as HTMLInputElement;
        const empty = this.querySelector(".empty") as HTMLElement;
        const groups = [
            ...this.querySelectorAll<HTMLDetailsElement>("details.group"),
        ];

        const filter = () => {
            const query = input.value.trim().toLowerCase();
            let shown = 0;
            for (const group of groups) {
                const labelMatches = (
                    group.querySelector(".label")?.textContent ?? ""
                )
                    .toLowerCase()
                    .includes(query);
                let visible = 0;
                group.querySelectorAll("li").forEach((item) => {
                    const matches =
                        !query ||
                        labelMatches ||
                        (item.textContent ?? "").toLowerCase().includes(query);
                    item.toggleAttribute("data-hidden", !matches);
                    if (matches) visible++;
                });
                group.toggleAttribute("data-hidden", visible === 0);
                if (query && visible > 0 && !group.open) {
                    group.open = true;
                    group.dataset.openedByFilter = "";
                }
                if (!query && group.dataset.openedByFilter !== undefined) {
                    group.open = false;
                    delete group.dataset.openedByFilter;
                }
                shown += visible;
            }
            empty.hidden = shown > 0;
        };

        input.addEventListener("input", filter);
        input.addEventListener("keydown", (event) => {
            if (event.key !== "Escape") return;
            input.value = "";
            filter();
            input.blur();
        });
    }
}

customElements.define("sidebar-filter", SidebarFilter);

const isEditable = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

if (!document.documentElement.hasAttribute("data-sidebar-filter-key")) {
    document.documentElement.setAttribute("data-sidebar-filter-key", "");
    window.addEventListener(
        "keydown",
        (event) => {
            if (
                event.key !== "/" ||
                event.metaKey ||
                event.ctrlKey ||
                event.altKey ||
                isEditable(event.target)
            )
                return;
            const inputs = [
                ...document.querySelectorAll<HTMLInputElement>(
                    "sidebar-filter input",
                ),
            ];
            const input = inputs.find(
                (candidate) => candidate.getClientRects().length > 0,
            );
            if (!input) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            input.focus();
        },
        true,
    );
}
