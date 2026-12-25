// Builds the single-file GitHub Pages version: inlines the built client
// (client/dist) into one self-contained index.html at the repository root,
// so https://shahbazkhan162207-source.github.io/global-visa-application-system/
// opens the full system. Run after building the client:
//   bun ./client/build.mjs && node scripts/build-github-pages.mjs
// On GitHub Pages there is no server, so the app runs its action contract
// inside the visitor's browser (client/src/local-api.ts): account and
// saved data stay only on that device.
//
// The country-card photos (JPG) and flag images (SVG) are separate files
// in client/dist/assets; they are inlined here as data URIs so the one
// index.html needs no other file and no card can show a broken image.
// Photos are downscaled for the Pages copy only (card display size) when
// GraphicsMagick (`gm`) is available; otherwise the original bytes are
// inlined unchanged. The Muse artifact itself always uses the originals.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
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
    // No GraphicsMagick on this machine — inline the original photo.
  }
  return `data:image/jpeg;base64,${readFileSync(path).toString("base64")}`;
}

let inlined = 0;
for (const file of assets) {
  const ref = `./assets/${file}`;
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
  js = js.split(ref).join(uri);
  inlined += 1;
}
if (js.includes("./assets/")) {
  throw new Error("Some ./assets/ references were not inlined — the Pages file would show broken images.");
}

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
    <script type="module">${js}</script>
  </body>
</html>
`;
writeFileSync(join(process.cwd(), "index.html"), html);
writeFileSync(join(process.cwd(), ".nojekyll"), "");
console.log(
  `index.html written (${(html.length / 1024 / 1024).toFixed(2)} MB, ${inlined} images inlined) + .nojekyll`,
);
