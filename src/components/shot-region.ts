export type Region = [number, number, number, number];

const BASE_WIDTH = 1552;
const shots = import.meta.glob<{ default: ImageMetadata }>(
    "/src/assets/screenshots/**/*.png",
    { eager: true },
);

export function shotLayout(name: string, region?: Region) {
    const shot = shots[`/src/assets/screenshots/${name}.png`]?.default;
    if (!shot) throw new Error(`Unknown screenshot "${name}"`);

    const scale = shot.width / BASE_WIDTH;
    const [x, y, w, h] = region ?? [0, 0, BASE_WIDTH, shot.height / scale];
    if (
        x < 0 ||
        y < 0 ||
        (x + w) * scale > shot.width + 1 ||
        (y + h) * scale > shot.height + 1
    ) {
        throw new Error(
            `Region ${region} is outside ${name}.png (${BASE_WIDTH}x${Math.round(shot.height / scale)})`,
        );
    }

    const ratio = `aspect-ratio:${w}/${h}`;
    const frameStyle = region
        ? `${ratio};--w:${(BASE_WIDTH / w) * 100}%;--x:${-(x / w) * 100}%;--y:${-(y / h) * 100}%`
        : ratio;
    return { shot, width: w, frameStyle };
}
