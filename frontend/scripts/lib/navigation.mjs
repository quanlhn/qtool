import { readFile } from "node:fs/promises";

/** The catalog is the only place that lists the tools, so the scripts count there instead of keeping a number. */
export const TOOL_COUNT = (
  await readFile(
    new URL("../../src/app/core/catalog/tool-catalog.ts", import.meta.url),
    "utf8",
  )
).match(/^ {2}definition\(/gm).length;

/** Page expression to await: unfolds every group of the sidebar, so all its links can take the focus. */
export const OPEN_GROUPS = `(async()=>{document.querySelectorAll('.navigation-toggle[aria-expanded="false"]').forEach(b=>b.click());await new Promise(r=>setTimeout(r,80))})()`;
