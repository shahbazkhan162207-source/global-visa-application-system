// Builds the GitHub Pages version from the built client (client/dist):
// index.html at the repository root plus photo/flag chunks in
// assets/gv-*.js, so
// https://shahbazkhan162207-source.github.io/global-visa-application-system/
// opens the full system. Run after building the client:
//   bun ./client/build.mjs && node scripts/build-github-pages.mjs
// On GitHub Pages there is no server, so the app runs its action contract
// inside the visitor's browser (client/src/local-api.ts): account and
// saved data stay only on that device.
//
// The country-card photos (JPG) and flag images (SVG) are separate files
// in client/dist/assets. They become data URIs in assets/gv-*.js chunks
// (window.__GV[i]) that index.html loads before the app, so no card can
// show a broken image. Chunked (26 Dec 2026) because one 12 MB
// index.html exceeds GitHub's upload request limit (HTTP 413); each
// chunk stays ~1.7 MB. Photos are downscaled for the Pages copy only
// (card display size) when GraphicsMagick (`gm`) is available;
// otherwise the original bytes are used unchanged. The Muse artifact
// itself always uses the originals.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = join(process.cwd(), "client", "dist");
const assets = readdirSync(join(dist, "assets"));
const jsFile = assets.find((f) => f.endsWith(".js"));
const cssFile = assets.find((f) => f.endsWith(".css"));
if (!jsFile || !cssFile) throw new Error("client/dist/assets is missing the built JS/CSS — build the client first.");

const css = readFileSync(join(dist, "assets", cssFile), "utf8");
// A literal </script> inside the bundle would close the inline script tag.
let js = readFileSync(join(dist, "assets", jsFile), "utf8").replaceAll("</script", "<\\/script");

function photoDataUri(file) {
  const path = join(dist, "assets", file);
  try {
    const smaller = execFileSync(
      "gm",
      ["convert", path, "-resize", "380x", "-quality", "65", "jpg:-"],
      { maxBuffer: 16 * 1024 * 1024 },
    );
    if (smaller.length > 0) return `data:image/jpeg;base64,${smaller.toString("base64")}`;
  } catch {
    // No GraphicsMagick on this machine — use the original photo.
  }
  return `data:image/jpeg;base64,${readFileSync(path).toString("base64")}`;
}

const uris = [];
// Order of first appearance in the bundle: the chunk packing stays
// stable between builds, so unchanged chunks never need re-uploading
// and the live Pages copy never mixes old/new images.
const orderedAssets = [...assets].sort(
  (a, b) => js.indexOf(`"./assets/${a}"`) - js.indexOf(`"./assets/${b}"`),
);
for (const file of orderedAssets) {
  const ref = `"./assets/${file}"`;
  if (!js.includes(ref)) continue;
  let uri;
  if (file.endsWith(".jpg") || file.endsWith(".jpeg")) {
    uri = photoDataUri(file);
  } else if (file.endsWith(".svg")) {
    const svg = readFileSync(join(dist, "assets", file), "utf8");
    uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  } else if (file.endsWith(".png")) {
    uri = `data:image/png;base64,${readFileSync(join(dist, "assets", file)).toString("base64")}`;
  } else {
    continue;
  }
  js = js.split(ref).join(`window.__GV[${uris.length}]`);
  uris.push(uri);
}
if (js.includes("./assets/")) {
  throw new Error("Some ./assets/ references were not replaced — the Pages copy would show broken images.");
}

// Pack the data URIs into ~1.7 MB chunk files, in order.
const CHUNK_LIMIT = 1_750_000;
const chunks = [];
let chunk = "window.__GV=window.__GV||[];\n";
let chunkEntries = 0;
for (let i = 0; i < uris.length; i += 1) {
  const line = `window.__GV[${i}]=${JSON.stringify(uris[i])};\n`;
  if (chunk.length + line.length > CHUNK_LIMIT && chunkEntries > 0) {
    chunks.push(chunk);
    chunk = "window.__GV=window.__GV||[];\n";
    chunkEntries = 0;
  }
  chunk += line;
  chunkEntries += 1;
}
chunks.push(chunk);

mkdirSync(join(process.cwd(), "assets"), { recursive: true });
chunks.forEach((content, i) => {
  writeFileSync(join(process.cwd(), "assets", `gv-${i}.js`), content);
});
const chunkTags = chunks.map((_, i) => `    <script src="./assets/gv-${i}.js"></script>`).join("\n");

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no" />
    <meta name="color-scheme" content="light dark" />
    <meta name="description" content="Viyora — Apply yourself. No agent. Global self-apply guidance for Study, Job, Visit and Hajj/Umrah, plus Business, Family, Medical and Transit. Guidance only — you apply and pay yourself on official websites." />
    <link rel="icon" href="data:," />
    <title>Viyora — Apply yourself. No agent.</title>
    <style>${css}</style>
  </head>
  <body>
    <div data-generated-space-root=""></div>
    <noscript><p style="font-family:system-ui;padding:2rem">Viyora needs JavaScript enabled.</p></noscript>
${chunkTags}
    <script type="module">${js}</script>
  </body>
</html>
`;
writeFileSync(join(process.cwd(), "index.html"), html);
writeFileSync(join(process.cwd(), ".nojekyll"), "");
console.log(
  `index.html written (${(html.length / 1024 / 1024).toFixed(2)} MB) + ${chunks.length} chunks in assets/gv-*.js (${uris.length} images) + .nojekyll`,
);
