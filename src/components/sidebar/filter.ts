class SidebarFilter extends HTMLElement {
    connectedCallback() {
        const input = this.querySelector("input");
        const empty = this.querySelector<HTMLElement>(".empty");
        if (!input || !empty) return;
        const groups = [
            ...this.querySelectorAll<HTMLDetailsElement>(
                ".groups > details.group",
            ),
        ];

        const visit = (
            group: HTMLDetailsElement,
            query: string,
            forced: boolean,
        ): number => {
            const labelMatches = (
                group.querySelector(":scope > summary .label")?.textContent ??
                ""
            )
                .toLowerCase()
                .includes(query);
            const all = !query || forced || labelMatches;
            let visible = 0;
            group.querySelectorAll(":scope > ul > li").forEach((item) => {
                const nested = item.querySelector<HTMLDetailsElement>(
                    ":scope > details.group",
                );
                const count = nested
                    ? visit(nested, query, all)
                    : Number(
                          all ||
                              (item.textContent ?? "")
                                  .toLowerCase()
                                  .includes(query),
                      );
                item.toggleAttribute("data-hidden", count === 0);
                visible += count;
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
            return visible;
        };

        const filter = () => {
            const query = input.value.trim().toLowerCase();
            const shown = groups.reduce(
                (total, group) => total + visit(group, query, false),
                0,
            );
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
