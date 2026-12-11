import { transformWithOxc } from "vite";
import source from "./restore.ts?raw";

export const { code: restore } = await transformWithOxc(source, "restore.ts", {
    lang: "ts",
});
