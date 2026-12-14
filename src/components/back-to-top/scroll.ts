const button = document.querySelector<HTMLButtonElement>(".back-to-top");
const progress = button?.querySelector<SVGCircleElement>(".progress");

if (button && progress) {
    document.body.append(button);

    const update = () => {
        const page = document.documentElement;
        const scrollable = page.scrollHeight - page.clientHeight;
        const done =
            scrollable > 0 ? Math.min(page.scrollTop / scrollable, 1) : 0;
        const visible = page.scrollTop > 300;
        progress.style.strokeDashoffset = String(1 - done);
        button.toggleAttribute("data-visible", visible);
        button.toggleAttribute("inert", !visible);
    };

    window.addEventListener("scroll", update, { passive: true });
    button.addEventListener("click", () =>
        window.scrollTo({
            top: 0,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "auto"
                : "smooth",
        }),
    );
    update();
    requestAnimationFrame(() => button.setAttribute("data-ready", ""));
}
