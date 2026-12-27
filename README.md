# Viyora — Apply yourself. No agent.

**▶ Live system: https://shahbazkhan162207-source.github.io/global-visa-application-system/**

**Viyora** is a global **self-apply guidance system** for **Study, Job, Visit, Business, Family/Spouse, Medical, Transit and Hajj/Umrah** visas.

The idea is simple: remove the agent from the middle. The system shows you, step by step, what to do — and you apply and pay **yourself, directly on the official website** of the country, university, employer or authority.

> **Guidance only.** This software does not submit applications, does not collect application fees or documents, and does not guarantee any visa, scholarship or job. Always confirm fees, deadlines and rules on the official website before you apply or pay.

## How it works

One question per screen, big clear buttons:

1. **What do you want?** — Study / Job / Visit / Hajj & Umrah, plus **More visa types**: Business, Family/Spouse, Medical, Transit
2. **Continent**, then **country** (each country opens with its own flag theme)
3. For Study: **funding type** (Fully Funded, Partially Funded, Tuition-Free, Scholarship/Discount, Self-Funded, or Show All)
4. **Universities arranged by field** — Computer/IT/AI, Medical & Health, Engineering, Business & Finance, Law, Natural Sciences, Agriculture & Food, Architecture & Design, Arts/Education, Hospitality & Tourism
5. Your **exact sub-field** (for example Medical → Dentist), then a separate **Guide page** with the official link, documents, fees and next steps

Detail-entry forms open in popups, so pages stay clean and to the point.

## Features

- **Study** — scholarships and university routes with official links, funding type, deadlines and eligibility warnings (including "not open to Pakistan" and discontinued programmes, so nobody wastes time on a closed door)
- **Jobs** — work routes by country and field, with official sources
- **Visit** — visit-visa guidance by country
- **Business, Family/Spouse, Medical, Transit** — same simple flow (region → country → questions → Guide page) with official links, documents and scam warnings
- **Choose an option, then requirements & file** — after choosing a university/job/visa option, see its requirements, optionally add your documents on your phone, see exactly what is missing, and build one professional file
- **Step-by-step Back** — Back always returns one step with your selections kept; Home is a separate button
- **Hajj & Umrah** — its own separate page, with official sources (for example Pakistan's Hajj portal and Nusuk), a 3-tap personal plan, Makkah/Madinah hotels with names, distance and dated charges, packages/expenses calculator, and a before-you-pay operator check
- **Document scan on your own device** — check your documents without uploading passport or bank details
- **File builder** — build your application file (checklist, merged documents, renamed files) on your device
- **Country-wise CV builder**, personal report, fees calculator and route check
- **Scam Checker** — spot fake agents and fake offers before you pay anyone
- **My applications tracker**, saved items and deadline reminders
- **Daily official updates** — new, changed and closed announcements, each with its official source link
- **Many languages**, including English, Roman Urdu, Urdu and Arabic (right-to-left included)
- **Privacy first** — each account sees only its own data; private notes are encrypted in the browser with the user's own PIN

## Tech stack

- React 19 + TypeScript
- Tailwind CSS v4
- TanStack Query
- Drizzle ORM + SQLite (schema in `server/src/schema.ts`, migrations in `drizzle/`)
- Zod for typed server actions (`server/src/actions.ts`)
- pdf-lib and JSZip for on-device file building
- Bun for building

## Repository structure

```text
index.html      Small shell served by GitHub Pages (do not edit by hand);
                assets/app-*.js/css = the app, assets/gv-*.js = country
                photos/flags streamed in after first paint
client/src/     React app (screens, flow, catalogue data, languages, theme)
server/src/     Typed server actions, account auth, database schema
drizzle/        SQLite migrations
scripts/        build-github-pages.mjs — rebuilds the root index.html
space.json      App metadata
package.json    Dependencies and build scripts
```

## Running it

**GitHub Pages (live):** https://shahbazkhan162207-source.github.io/global-visa-application-system/ — a small `index.html` shell loads the hashed app JS/CSS from `assets/` (browser-cached between visits); country photos/flags stream in afterwards from `assets/gv-*.js`, so the home page opens fast even on slow connections.

GitHub Pages has no server, so on that link the system runs its action contract inside the visitor's own browser (`client/src/local-api.ts`):

- Account (CNIC username + password, recovery key, lockout) and all saved data — applications, checklists, profile/CV, saved items, file checklist, scam checks, encrypted vault — are kept **only in that browser on that device** (`localStorage`). CNIC/mobile/Gmail are stored only as a one-way hash + masked text; passwords are PBKDF2-hashed. Nothing is sent to any server, and clearing browser data deletes the account on that device.
- Universities search fetches the same public Hipo university directory live.
- Official updates shows the fixed official watchlist as direct links to the official pages (browsers cannot read most government pages directly), so fees/dates/rules are confirmed on the official page itself — no unverified NEW/CHANGED/CLOSED marks.
- Related research matches this system's own verified catalogue (official links only) and says so.

The same source also runs as a Muse web artifact, where the typed server actions (`server/src/actions.ts`), database and twice-daily official-updates engine run on the Muse space runtime. To rebuild the GitHub Pages files after changing the client: build the client, then run `node scripts/build-github-pages.mjs` (it writes the shell `index.html`, hashed `assets/app-*.js/css`, and photo/flag data-URI chunks `assets/gv-*.js` that stream in after first paint; the source photo files under `client/src/assets/` are binary and are not stored in this repository, so a fresh clone needs them restored before rebuilding the client).

No user data is in this repository: no database, no accounts, no uploaded documents and no secrets. Visa, scholarship and job information is taken from official sources and each listing carries its source link and last-checked date; rules change, so always verify on the official website.

## License

No open-source license is granted. All rights reserved by the repository owner. Please contact the owner before reusing this code.
