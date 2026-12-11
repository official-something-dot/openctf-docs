const namespace = "http://www.w3.org/2000/svg";

function path(className: string) {
    const element = document.createElementNS(namespace, "path");
    element.setAttribute("class", className);
    element.setAttribute("fill", "none");
    element.setAttribute("stroke-width", "2");
    return element;
}

function setup(root: HTMLElement) {
    const nav = root.querySelector("nav");
    if (!nav) return;
    const links = [...nav.querySelectorAll<HTMLAnchorElement>("a")];
    if (links.length === 0) return;

    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("class", "toc-rail");
    svg.setAttribute("aria-hidden", "true");
    const base = path("toc-rail-base");
    const active = path("toc-rail-active");
    active.setAttribute("stroke-linecap", "round");
    const probe = path("");
    svg.append(base, active, probe);
    nav.prepend(svg);

    let segments: { start: number; length: number }[] = [];
    let total = 0;

    const measure = (d: string) => {
        probe.setAttribute("d", d);
        return probe.getTotalLength();
    };

    const draw = () => {
        const box = nav.getBoundingClientRect();
        if (box.height === 0) return;
        const points = links.map((link) => {
            const rect = link.getBoundingClientRect();
            return {
                x: rect.left - box.left + 1,
                top: rect.top - box.top,
                bottom: rect.bottom - box.top,
            };
        });

        let d = "";
        let length = 0;
        segments = [];
        let previous: (typeof points)[number] | undefined;
        for (const point of points) {
            if (!previous) {
                d += `M ${point.x} ${point.top} `;
            } else if (Math.abs(point.x - previous.x) < 0.5) {
                d += `L ${point.x} ${point.top} `;
                length += point.top - previous.bottom;
            } else {
                const middle = (previous.bottom + point.top) / 2;
                const curve = `C ${previous.x} ${middle}, ${point.x} ${middle}, ${point.x} ${point.top} `;
                d += curve;
                length += measure(
                    `M ${previous.x} ${previous.bottom} ${curve}`,
                );
            }
            d += `L ${point.x} ${point.bottom} `;
            segments.push({ start: length, length: point.bottom - point.top });
            length += point.bottom - point.top;
            previous = point;
        }
        total = length;
        base.setAttribute("d", d);
        active.setAttribute("d", d);
        mark();
    };

    const mark = () => {
        const index = links.findIndex(
            (link) => link.getAttribute("aria-current") === "true",
        );
        const segment = segments[index];
        if (!segment) {
            active.style.strokeDasharray = "0 " + (total + 1);
            return;
        }
        active.style.strokeDasharray = `${segment.length} ${total + 1}`;
        active.style.strokeDashoffset = `${-segment.start}`;
    };

    new MutationObserver(mark).observe(nav, {
        attributes: true,
        attributeFilter: ["aria-current"],
        subtree: true,
    });
    new ResizeObserver(draw).observe(nav);
    draw();
}

document.querySelectorAll<HTMLElement>("starlight-toc").forEach(setup);
