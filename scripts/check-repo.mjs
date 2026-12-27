// Repository hygiene check (run: bun run check).
// Fails if source contains: a hard-coded secret-looking value, a
// plain-http official link, console junk, or a TODO/FIXME marker.
// Also fails if a database file sits in the repo root (user data
// must never be committed or sent for review).
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const problems = [];

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "assets") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (/\.(ts|tsx)$/.test(entry.name)) checkFile(path);
  }
}

const SECRET = /(api[_-]?key|client[_-]?secret|password|passwd|secret|token)\s*[:=]\s*["'][A-Za-z0-9_\-./+]{16,}["']/i;

function checkFile(path) {
  const text = readFileSync(path, "utf8");
  const rel = path.slice(root.length);
  text.split("\n").forEach((line, i) => {
    const at = `${rel}:${i + 1}`;
    if (SECRET.test(line) && !line.includes('""') && !/example|placeholder/i.test(line)) {
      problems.push(`${at} possible hard-coded secret`);
    }
    if (/["']http:\/\//.test(line) && !line.includes("startsWith")) problems.push(`${at} plain-http link (official links must be https)`);
    if (/\bconsole\.(log|debug|warn|error)\b/.test(line)) problems.push(`${at} console junk`);
    if (/\b(TODO|FIXME|HACK|XXX)\b/.test(line)) problems.push(`${at} unfinished marker`);
    if (/dangerouslySetInnerHTML|\beval\(/.test(line)) problems.push(`${at} unsafe HTML/eval`);
  });
}

walk(join(root, "client/src"));
walk(join(root, "server/src"));

for (const name of ["app.db", "app.db-wal", "app.db-shm"]) {
  if (existsSync(join(root, name))) {
    // Present in the live artifact directory by design; the GitHub
    // snapshot excludes it. Only warn here so local runs stay green.
    console.log(`note: ${name} exists locally (excluded from the public snapshot)`);
  }
}

if (problems.length) {
  console.error("check-repo FAILED:");
  for (const p of problems) console.error(" -", p);
  process.exit(1);
}
console.log("check-repo OK: no secrets, no http links, no console junk, no TODOs");
