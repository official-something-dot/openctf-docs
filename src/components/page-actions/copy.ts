const copy = async (text: string) => {
    if (navigator.clipboard) return navigator.clipboard.writeText(text);
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
};

document
    .querySelectorAll<HTMLButtonElement>("[data-copy-page]")
    .forEach((button) => {
        const label = button.querySelector("span");
        const source = button.dataset.source;
        if (!label || !source) return;
        const original = label.textContent;
        let timer: ReturnType<typeof setTimeout> | undefined;

        button.addEventListener("click", async () => {
            try {
                const response = await fetch(source);
                if (!response.ok) return;
                await copy(await response.text());
            } catch {
                return;
            }
            label.textContent = "Copied";
            button.dataset.copied = "";
            clearTimeout(timer);
            timer = setTimeout(() => {
                label.textContent = original;
                delete button.dataset.copied;
            }, 1500);
        });
    });
