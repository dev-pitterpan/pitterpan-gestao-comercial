import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
const root = new URL("../", import.meta.url);
const source = new URL("node_modules/maplibre-gl/", root);
const { version } = JSON.parse(
  await readFile(new URL("package.json", source), "utf8"),
);
const target = new URL(`public/vendor/maplibre/${version}/`, root);
await mkdir(target, { recursive: true });
// Serve the exact installed worker from our own origin; no CDN or mismatched versions.
const worker = await readFile(
  new URL("dist/maplibre-gl-worker.mjs", source),
  "utf8",
);
await writeFile(
  new URL("maplibre-gl-worker.mjs", target),
  worker.replace(/\/\/# sourceMappingURL=.*$/m, ""),
);
await copyFile(new URL("LICENSE.txt", source), new URL("LICENSE.txt", target));
