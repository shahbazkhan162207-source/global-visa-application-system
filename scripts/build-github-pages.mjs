// Builds the single-file GitHub Pages version: inlines the built client
// (client/dist) into one self-contained index.html at the repository root,
// so https://shahbazkhan162207-source.github.io/global-visa-application-system/
// opens the full system. Run after building the client:
//   bun ./client/build.mjs && node scripts/build-github-pages.mjs
// On GitHub Pages there is no server, so the app runs its action contract
// inside the visitor's browser (client/src/local-api.ts): account and
// saved data stay only on that device.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = join(process.cwd(), "client", "dist");
const assets = readdirSync(join(dist, "assets"));
const jsFile = assets.find((f) => f.endsWith(".js"));
const cssFile = assets.find((f) => f.endsWith(".css"));
if (!jsFile || !cssFile) throw new Error("client/dist/assets is missing the built JS/CSS — build the client first.");

const css = readFileSync(join(dist, "assets", cssFile), "utf8");
// A literal </script> inside the bundle would close the inline script tag.
const js = readFileSync(join(dist, "assets", jsFile), "utf8").replaceAll("</script", "<\\/script");

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no" />
    <meta name="color-scheme" content="light dark" />
    <meta name="description" content="Global self-apply guidance system for Study, Job, Visit and Hajj/Umrah visas. Guidance only — you apply and pay yourself on official websites." />
    <link rel="icon" href="data:," />
    <title>Global Visa Application System</title>
    <style>${css}</style>
  </head>
  <body>
    <div data-generated-space-root=""></div>
    <noscript><p style="font-family:system-ui;padding:2rem">Global Visa Application System needs JavaScript enabled. / Is system ke liye JavaScript on karein.</p></noscript>
    <script type="module">${js}</script>
  </body>
</html>
`;
writeFileSync(join(process.cwd(), "index.html"), html);
writeFileSync(join(process.cwd(), ".nojekyll"), "");
console.log(`index.html written (${(html.length / 1024 / 1024).toFixed(2)} MB) + .nojekyll`);
