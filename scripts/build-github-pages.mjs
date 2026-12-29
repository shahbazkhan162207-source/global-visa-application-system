// Builds the GitHub Pages version from the built client (client/dist):
// a small index.html + hashed app JS/CSS + photo/flag chunks in
// assets/gv-*.js, so
// https://shahbazkhan162207-source.github.io/global-visa-application-system/
// opens the full system FAST.
//
// Performance redesign (27 Dec 2026, owner: "bilkul smooth fluent,
// kisi cheez mein time na lage, jitna bhi traffic ho"):
//   BEFORE: index.html inlined the whole 3.1 MB app AND six classic
//   <script> chunks carrying every country photo/flag as data URIs
//   (~9.6 MB) loaded BEFORE the app — ~13 MB had to download and
//   parse before anything appeared, on every visit (no caching,
//   everything was one inline blob).
//   NOW: index.html is a few KB (brand splash paints instantly),
//   the app JS/CSS are separate hashed files the browser caches
//   between visits, and the photo/flag chunks stream in AFTER the
//   app is already interactive. Image references become
//   window.__GVref(i) — a tiny object whose toString() returns the
//   real data URI once its chunk has arrived, or a transparent
//   placeholder until then (cards keep their dark background, name
//   and facts, so nothing looks broken and layout never jumps).
//   Each chunk arrival fires "gv-photos-ready"; the app re-renders
//   once per chunk and photos fade in. Home-critical photos (hero +
//   popular countries + their flags) are packed into the first
//   chunk so they arrive first. Photos are downscaled WebP for the
//   Pages copy only; the Muse artifact uses the original files.
//   Binary image files still cannot be pushed through the GitHub
//   connector (UTF-8 snapshot only), which is why data URIs remain.
//
// On GitHub Pages there is no server, so the app runs its action
// contract inside the visitor's browser (client/src/local-api.ts):
// account and saved data stay only on that device.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = join(process.cwd(), "client", "dist");
const assets = readdirSync(join(dist, "assets"));
const jsFile = assets.find((f) => f.endsWith(".js"));
const cssFile = assets.find((f) => f.endsWith(".css"));
if (!jsFile || !cssFile) throw new Error("client/dist/assets is missing the built JS/CSS — build the client first.");

const css = readFileSync(join(dist, "assets", cssFile), "utf8");
let js = readFileSync(join(dist, "assets", jsFile), "utf8");

function photoDataUri(file) {
  const path = join(dist, "assets", file);
  // WebP at card size is ~30% smaller than JPEG; fall back to JPEG,
  // then to the original bytes, so a missing gm never breaks images.
  for (const [format, mime, quality] of [["webp", "image/webp", "62"], ["jpg", "image/jpeg", "65"]]) {
    try {
      const smaller = execFileSync(
        "gm",
        ["convert", path, "-resize", "360x", "-quality", quality, `${format}:-`],
        { maxBuffer: 16 * 1024 * 1024 },
      );
      if (smaller.length > 0) return `data:${mime};base64,${smaller.toString("base64")}`;
    } catch {
      // try the next format
    }
  }
  return `data:image/jpeg;base64,${readFileSync(path).toString("base64")}`;
}

// Home-critical images first: hero collage + popular country cards
// (photos and their flags), so the first chunk paints the home page.
const PRIORITY = [
  "france", "united-states", "india", "italy", "egypt", "united-arab-emirates",
  "germany", "united-kingdom", "hungary", "saudi-arabia", "thailand",
  "canada", "australia", "turkiye", "malaysia", "sri-lanka", "morocco",
  "pakistan",
  // flags for the same (flag-icons names are ISO codes)
  "fr", "us", "in", "it", "eg", "ae", "de", "gb", "hu", "sa", "th",
  "ca", "au", "tr", "my", "lk", "ma", "pk",
];
const priorityRank = (file) => {
  const base = file.replace(/-[a-z0-9]+\.(jpg|jpeg|svg|png)$/i, "");
  const i = PRIORITY.indexOf(base);
  return i === -1 ? PRIORITY.length : i;
};

const referenced = assets
  .filter((f) => /\.(jpg|jpeg|svg|png)$/i.test(f) && js.includes(`"./assets/${f}"`))
  .sort((a, b) => priorityRank(a) - priorityRank(b) || js.indexOf(`"./assets/${a}"`) - js.indexOf(`"./assets/${b}"`));

const uris = [];
for (const file of referenced) {
  const ref = `"./assets/${file}"`;
  let uri;
  if (file.endsWith(".jpg") || file.endsWith(".jpeg")) {
    uri = photoDataUri(file);
  } else if (file.endsWith(".svg")) {
    const svg = readFileSync(join(dist, "assets", file), "utf8");
    uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  } else {
    uri = `data:image/png;base64,${readFileSync(join(dist, "assets", file)).toString("base64")}`;
  }
  js = js.split(ref).join(`window.__GVref(${uris.length})`);
  uris.push(uri);
}
if (js.includes("./assets/")) {
  throw new Error("Some ./assets/ references were not replaced — the Pages copy would show broken images.");
}

// Pack the data URIs into ~1.1 MB chunks, priority order preserved.
const CHUNK_LIMIT = 1_100_000;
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

const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 10);
const appJsName = `app-${hash(js)}.js`;
const appCssName = `app-${hash(css)}.css`;

mkdirSync(join(process.cwd(), "assets"), { recursive: true });
// Remove stale hashed app files / old chunks from previous builds so
// the repo never serves a mix of versions.
for (const old of readdirSync(join(process.cwd(), "assets"))) {
  if (/^(app-[a-z0-9]+\.(js|css)|gv-\d+\.js)$/.test(old)) {
    rmSync(join(process.cwd(), "assets", old));
  }
}
writeFileSync(join(process.cwd(), "assets", appJsName), js);
writeFileSync(join(process.cwd(), "assets", appCssName), css);
chunks.forEach((content, i) => {
  writeFileSync(join(process.cwd(), "assets", `gv-${i}.js`), content);
});

const chunkList = chunks.map((_, i) => `"./assets/gv-${i}.js"`).join(",");
const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#0f2a5c" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Viyora" />
    <meta name="application-name" content="Viyora" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="apple-touch-icon" href="./icon.svg" />
    <meta name="description" content="Viyora — Apply yourself. No agent. Global self-apply guidance for Study, Job, Visit and Hajj/Umrah, plus Business, Family, Medical and Transit. Guidance only — you apply and pay yourself on official websites." />
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 160'%3E%3Ccircle cx='80' cy='80' r='72' fill='none' stroke='%23c39a3b' stroke-width='6'/%3E%3Crect x='38' y='38' width='84' height='84' rx='22' fill='%231d4ed8'/%3E%3Cpath d='M52 108 L78 84 L64 70 L96 52 L84 96 L72 108 L66 94 Z' fill='white'/%3E%3C/svg%3E" />
    <title>Viyora — Apply yourself. No agent.</title>
    <link rel="stylesheet" href="./assets/${appCssName}" />
    <style>
      #brand-splash{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;background:#f8fafc;opacity:1;transition:opacity .22s ease}
      #brand-splash.brand-splash-leaving{opacity:0;pointer-events:none}
      #brand-splash .bs-inner{display:flex;flex-direction:column;align-items:center;text-align:center;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
      #brand-splash svg{width:min(58vw,208px);height:auto;display:block}
      #brand-splash .bs-name{margin:18px 0 0;font-size:clamp(30px,9vw,42px);font-weight:800;letter-spacing:-.02em;line-height:1.1;color:#0f172a}
      #brand-splash .bs-line{display:block;width:56px;height:3px;margin-top:13px;border-radius:999px;background:#c39a3b}
      #brand-splash .bs-tag{margin:11px 0 0;font-size:17px;font-weight:700;color:#0f2a5c}
      #brand-splash .bs-vision{margin:8px auto 0;max-width:320px;font-size:13.5px;font-weight:500;line-height:1.55;color:#475569}
      @media (prefers-color-scheme:dark){
        #brand-splash{background:#0b1220}
        #brand-splash .bs-name{color:#f1f5f9}
        #brand-splash .bs-tag{color:#a8b8c8}
        #brand-splash .bs-line{background:#d9b45c}
      }
    </style>
    <script>
      // Photo/flag references resolve lazily: placeholder until the
      // chunk carrying that image has streamed in (see build script).
      window.__GV = window.__GV || [];
      (function () {
        var PLACEHOLDER = "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3C/svg%3E";
        var cache = {};
        window.__GVref = function (i) {
          if (!cache[i]) {
            var read = function () { return window.__GV[i] || PLACEHOLDER; };
            cache[i] = { toString: read, valueOf: read };
            cache[i][Symbol.toPrimitive] = read;
          }
          return cache[i];
        };
      })();
    </script>
  </head>
  <body>
    <div id="brand-splash" aria-hidden="true">
      <div class="bs-inner">
        <svg viewBox="0 0 160 160" role="presentation">
          <circle cx="80" cy="80" r="72" fill="none" stroke="#c39a3b" stroke-width="2.5" stroke-linecap="round" />
          <rect x="38" y="38" width="84" height="84" rx="22" fill="#1d4ed8" />
          <g transform="translate(52 52) scale(2.35)">
            <path fill="none" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.9.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
          </g>
        </svg>
        <p class="bs-name" dir="ltr">Viyora</p>
        <span class="bs-line"></span>
        <p class="bs-tag">Apply yourself. No agent.</p>
        <p class="bs-vision">Study, Job, Visit, Hajj/Umrah — one clear path, official links only, no agent in the middle.</p>
      </div>
    </div>
    <script>
      window.__brandSplashAt = Date.now();
      window.setTimeout(function () {
        var s = document.getElementById("brand-splash");
        if (s && !window.__brandSplashTaken) {
          s.classList.add("brand-splash-leaving");
          window.setTimeout(function () { s.remove(); }, 260);
        }
      }, 2000);
    </script>
    <div data-generated-space-root=""></div>
    <noscript><p style="font-family:system-ui;padding:2rem">Viyora needs JavaScript enabled.</p></noscript>
    <script type="module" src="./assets/${appJsName}"></script>
    <script>
      // Stream photo/flag chunks AFTER the app: sequential so the
      // home-critical first chunk wins the bandwidth, each arrival
      // re-renders photos in. Failures retry once, then stay as
      // placeholders (never a broken-image icon).
      (function () {
        var files = [${chunkList}];
        var lastDispatch = 0;
        function dispatch(force) {
          var now = Date.now();
          if (!force && now - lastDispatch < 250) return;
          lastDispatch = now;
          window.dispatchEvent(new Event("gv-photos-ready"));
        }
        var remaining = files.length;
        function load(i, retried) {
          var s = document.createElement("script");
          s.src = files[i];
          s.onload = function () { remaining--; dispatch(remaining === 0); };
          s.onerror = function () {
            if (!retried) { load(i, true); } else { remaining--; dispatch(remaining === 0); }
          };
          document.head.appendChild(s);
        }
        function loadAll() { for (var i = 0; i < files.length; i++) load(i, false); }
        if ("requestIdleCallback" in window) {
          requestIdleCallback(loadAll, { timeout: 600 });
        } else {
          setTimeout(loadAll, 30);
        }
      })();
    </script>
  </body>
</html>
`;
writeFileSync(join(process.cwd(), "index.html"), html);
writeFileSync(join(process.cwd(), ".nojekyll"), "");
// PWA install files for the public copy (text, so they push through the
// GitHub connector): manifest + service worker + SVG icon. The app also
// generates a PNG-icon manifest at runtime; iPhone uses Safari
// Add to Home Screen with the Apple meta above. No fake APK/IPA.
writeFileSync(join(process.cwd(), "manifest.webmanifest"), JSON.stringify({
  name: "Viyora — Apply yourself. No agent.",
  short_name: "Viyora",
  description: "Global self-apply visa guidance: Study, Job, Visit, Hajj/Umrah, Business, Family, Medical and Transit. Official links, deadlines and applying fees.",
  start_url: ".", scope: ".", display: "standalone", orientation: "portrait",
  background_color: "#0f2a5c", theme_color: "#0f2a5c",
  icons: [
    { src: "./icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    { src: "./icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
  ],
}, null, 2) + "\n");
writeFileSync(join(process.cwd(), "icon.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#0f2a5c"/><circle cx="256" cy="256" r="190" fill="none" stroke="#c39a3b" stroke-width="14"/><rect x="136" y="136" width="240" height="240" rx="58" fill="#1d4ed8"/><path d="M186 330 L252 262 L216 224 L316 168 L286 302 L252 330 L236 292 Z" fill="#ffffff"/></svg>\n`);
writeFileSync(join(process.cwd(), "sw.js"), `/* Viyora offline shell: app shell/static assets only, never API/account data. */
const CACHE = "viyora-shell-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(["./", "./index.html", "./manifest.webmanifest", "./icon.svg"])).then(() => self.skipWaiting()).catch(() => undefined));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()).catch(() => undefined));
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/actions")) return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((cache) => cache.put("./index.html", copy)).catch(() => undefined); return res; }).catch(() => caches.match("./index.html")));
    return;
  }
  event.respondWith(caches.match(req).then((cached) => {
    const network = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => undefined); } return res; }).catch(() => cached);
    return cached || network;
  }));
});
`);
const totalChunks = chunks.reduce((n, c) => n + c.length, 0);
console.log(
  `index.html written (${(html.length / 1024).toFixed(1)} KB) + assets/${appJsName} (${(js.length / 1024 / 1024).toFixed(2)} MB) + assets/${appCssName} (${(css.length / 1024).toFixed(0)} KB) + ${chunks.length} photo chunks (${(totalChunks / 1024 / 1024).toFixed(2)} MB, ${uris.length} images, streamed after first paint) + .nojekyll`,
);
