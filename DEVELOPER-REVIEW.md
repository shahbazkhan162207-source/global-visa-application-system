# Developer review — Viyora (A to Z)

Assalam-o-Alaikum, ye mera software **Viyora** hai — visa / study /
job / Hajj ke liye self-apply guidance system, agent ke baghair.
User khud official website par apply aur pay karta hai; hum fees ya
documents kabhi nahi lete, aur kisi visa/job/scholarship ki
guarantee nahi dete.

**Live link:** https://shahbazkhan162207-source.github.io/global-visa-application-system/
**Code (GitHub):** https://github.com/shahbazkhan162207-source/global-visa-application-system

**Fresh code ZIP (29 Dec 2026, latest source):** owner ke paas
`viyora-developer-package-2026-12-29.zip` — frontend + backend +
database schema/migrations + tests + docs. ZIP mein **koi database
file (`app.db`), koi `.env`, koi secret, koi user data nahi** hai
(secret scan karke banaya gaya hai). `.env.example` sirf khaali
placeholder names ke saath hai.

## Product kya hai

- 8 categories: Study, Job, Visit, Hajj/Umrah (alag section),
  Business, Family/Spouse, Medical, Transit — 197 countries &
  territories, har mulk se har mulk.
- Country-first flow: pehle apna mulk, phir purpose, continent,
  destination, exact sub-field, eligibility sawal; sirf eligible
  options, wajah ke saath. Back + Home har step par.
- **Login OPTIONAL hai (29 Dec 2026 rule):** poora software, Guide
  aur tools baghair login chalte hain. Login sirf faiday ke liye
  offer hota hai — updates/deadline alerts, data account mein save
  (doosray device par bhi), Favourites/tools account mein, in-account
  mailbox. Guest data device par rehta hai aur login par account
  mein merge ho jata hai. Aaj asal working sign-in email + password
  account hai. Google/Apple login ka code tayyar hai lekin public
  launch par owner ke domain + Google OAuth app / Apple Developer
  account ke baad live hoga — tab tak button working nahi dikhaya
  jata, fake login kabhi nahi.
- Har listing par deadline + applying fee (exact / FREE / saaf
  "check official"), step-by-step official links order mein,
  Compare, Timeline, "What you really pay" fee routes, Trust Centre
  (har number ka source + checked date).
- Strict country-scope: selected mulk ke ilawa kisi doosray mulk ke
  steps, fees, links ya figures nahi aate (matrix tests se checked).
- Latest dedicated Work routes (29 Dec 2026): Denmark (SIRI),
  Germany EU Blue Card, Netherlands HSM/Blue Card, UK Graduate,
  aur naye **Belgium** (region-wise thresholds: Flanders / Wallonia /
  Brussels, Brussels basic-remuneration + approval caveat),
  **Austria** (EU Blue Card €57,791/yr 14 payments; Red-White-Red
  other key workers €3,705/mo + special payments, 1 Jan 2027 se)
  aur **Poland** (PLN 4,950/mo 1 Jan 2027 se, hourly PLN 32.30,
  updated-contract warning, Blue Card sirf 150% rule — 2027 amount
  unpublished). Salary threshold kabhi applying fee nahi likha jata.
- Documents phone par hi scan/build hote hain (File Builder, CV);
  passport/bank details kabhi store nahi hote. PWA install
  Android/iPhone par asal hai (signed APK/IPA nahi — us ke liye
  owner signing key / Apple Developer chahiye).
- 25 languages (main flow), mobile-first, structured professional
  format (short headings, bullet lines, deadline/fee/link alag rows).

## Code structure (ZIP mein kya hai)

```text
client/src/     React 19 + TypeScript frontend
  App.tsx, easy-start.tsx (Guide/results), doors.tsx (browse doors),
  catalogue.ts (verified listings, job channels, fee routes),
  process-steps.tsx (country-scoped Guide steps, 4 languages),
  step-links-core.ts / deadline-fee-core.ts (ordered official links,
  deadline+fee facts), compare.tsx, tools.tsx (Trust Centre),
  local-api.ts (static-host action contract), i18n*.ts, theme.css,
  assets/ (country photos, flags, PWA icons)
client/         index.html, build.mjs, tsconfig.json
server/src/     Backend: actions.ts (typed server actions),
                auth.ts (email/Google/Apple/platform login),
                schema.ts (Drizzle SQLite schema), guards.ts
drizzle/        Database migrations 0001–0014 (structure only,
                koi user rows nahi)
tests/          bun test suite (country-scope matrix, deadline/fee,
                step-links, no-mixing, show-all, guards, structured
                text) — 29 Dec 2026: 82 pass / 0 fail
scripts/        build-github-pages.mjs, check-repo.mjs
index.html, assets/, sw.js, manifest.webmanifest
                GitHub Pages static build (live copy)
README.md, BACKEND.md, SECURITY.md, LAUNCH-CHECKLIST.md,
DEVELOPER-REVIEW.md, DATA-PLAN.md (har figure ka source/provenance),
.env.example (sirf placeholder names), space.json, package.json
```

ZIP mein **nahi** hai: `app.db` / koi `.db`, `.env`, `node_modules`,
build caches, audits, user uploads/documents, passwords/keys.

## Backend / database

- Typed server actions (`server/src/actions.ts`) + SQLite/Drizzle
  (`server/src/schema.ts`, migrations `drizzle/0001`–`0014`).
- Per-user partition: har personal row par `account_id`; guest ko
  sirf public data; ek user doosray ka data kabhi nahi dekh sakta
  (har personal action mein server-side enforced).
- Owner-only admin panel (counts, interest groups, email queue —
  personal data nahi), consent-based email alerts + unsubscribe,
  official updates engine (watchlist + official-domain search,
  NEW/CHANGED/CLOSED honest marks), account inbox/Favourites,
  export/delete my data, rate limits, input validation.
- Static (GitHub Pages) copy par server nahi hota: wahi action
  contract browser mein chalta hai (`client/src/local-api.ts`),
  account device-only rehta hai aur screen par saaf likha hai.

## Chalana / test karna

- Tests: `bun test tests/` (82 pass / 0 fail, 29 Dec 2026).
- Typecheck: `bun run typecheck` (client + server tsconfig).
- Repo check: `node scripts/check-repo.mjs` (secrets/http links).
- Note: kuch dependencies `file:` paths se pinned hain
  (`package.json`) jo owner ke build environment ke hain; public
  launch hosting par inhein normal npm versions se replace karna
  hoga — ye launch ka ek developer step hai, chhupaya nahi gaya.

## Honest launch gaps (owner steps)

1. Apna domain + HTTPS production hosting (persistent database +
   daily backups + restore test).
2. Google developer app (OAuth client ID) — code tayyar hai,
   client ID lagte hi Google login live. Apple login ke liye Apple
   Developer Program + Services ID + domain verification.
3. Email provider + sending domain verification (SPF/DKIM/DMARC) —
   tab tak alert emails queue mein `pending_provider` rehte hain,
   bheje nahi jate; update emails bhi provider ke baad hi jayengi.

Exact steps: `LAUNCH-CHECKLIST.md`. Architecture: `BACKEND.md`.
Security model: `SECURITY.md`. Har figure ka source: `DATA-PLAN.md`.

## Aap se mashwara chahiye

1. Design aur asani kaisi hai? Aam banda samajh sakta hai?
2. Code mein kya kami hai? (structure, security, database, login)
3. Launch ke liye kya kya chahiye: domain, Google/Apple login,
   email, hosting, backups — aur har cheez ka kharcha?
4. Aap isay aage barhane mein kya kar sakte hain aur kitna kharcha
   ayega?
