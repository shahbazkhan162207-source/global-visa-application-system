# Viyora — Apply yourself. No agent.

**▶ Live system: https://shahbazkhan162207-source.github.io/global-visa-application-system/**

**Viyora** is a global **self-apply guidance system** for **Study, Job, Visit, Business, Family/Spouse, Medical, Transit and Hajj/Umrah** visas.

The idea is simple: remove the agent from the middle. The system shows you, step by step, what to do — and you apply and pay **yourself, directly on the official website** of the country, university, employer or authority.

> **Guidance only.** This software does not submit applications, does not collect application fees or documents, and does not guarantee any visa, scholarship or job. Always confirm fees, deadlines and rules on the official website before you apply or pay.

## How it works

One question per screen, big clear buttons. **Login is optional**
(29 Dec 2026) — the full software, Guide and tools work without
login; login only adds updates/deadline alerts, account-saved data
across devices, Favourites/tools in the account and an in-account
mailbox:

1. **Your home country first**, then **what do you want?** — Study / Job / Visit / Hajj & Umrah, plus **More visa types**: Business, Family/Spouse, Medical, Transit
2. **Continent**, then **destination country**, then your exact sub-field and eligibility answers — only eligible options are shown, with reasons
3. A separate **Guide page** with the official link, documents, official fees, timeline and next steps — no login needed
4. **Optional login** — today the working sign-in is an email + password account (account, session, details and interest saved in the database; reload keeps you signed in; sign-out works); Google/Apple login are built and go live at public launch after the owner's domain + Google OAuth app / Apple Developer setup, and are never shown as working before then. Guest saves stay on the device and merge into the account at login

Detail-entry forms open in popups, so pages stay clean and to the point.

## Features

- **Study** — scholarships and university routes with official links, funding type, deadlines and eligibility warnings (including "not open to Pakistan" and discontinued programmes, so nobody wastes time on a closed door)
- **University Search** — type a specific university name (short names like KAUST/HBKU and close spellings work; suggestions appear as you type) and open its detail page: admissions open/closed/upcoming, subjects, levels, funding type (Fully Funded / Partially Funded / Self-Funded / Scholarship Available / Check Official), deadline + applying fee, and step-by-step official apply links, with favourite, compare, share and deadline-alert opt-in. Verified facts come only from the checked catalogue; directory-only universities honestly say Check Official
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
- **Optional login + database** — full Guide/tools without login; working email + password account today, Google/Apple login ready for public launch (never faked before then); details + interest group saved per account, guest data merges at login, deadline alerts with explicit consent and unsubscribe, sign-out and session persistence
- **Admin panel** — owner-only, server-checked: account/application/interest counts, interest groups, email queue, system status; never other users' personal data
- **Privacy first** — each account sees only its own data; private notes are encrypted in the browser with the user's own PIN; export/delete my data in My Data

See `BACKEND.md` for the backend architecture, `LAUNCH-CHECKLIST.md` for the public-launch checklist (built vs owner-only steps), `SECURITY.md` for the security model, and `DEVELOPER-REVIEW.md` for the developer-review message.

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
client/src/     React app (screens, flow, catalogue data, languages, theme;
                university-detail.tsx/.ts = university profile page + joining rules)
server/src/     Typed server actions, account auth, database schema;
                university-search-core.ts = the one shared university
                name-search engine (server, static copy and client)
drizzle/        SQLite migrations
scripts/        build-github-pages.mjs — rebuilds the root index.html;
                check-repo.mjs — secrets/http-link/console/TODO check
tests/          bun test — server guard unit tests
space.json      App metadata
package.json    Dependencies and build scripts
```

## Running it

**GitHub Pages (live):** https://shahbazkhan162207-source.github.io/global-visa-application-system/ — a small `index.html` shell loads the hashed app JS/CSS from `assets/` (browser-cached between visits); country photos/flags stream in afterwards from `assets/gv-*.js`, so the home page opens fast even on slow connections.

GitHub Pages has no server, so on that link the system runs its action contract inside the visitor's own browser (`client/src/local-api.ts`):

- There is no server database on the static copy, and login is optional everywhere; the account offer says honestly that **Google login starts at public launch** (owner domain + Google developer app) — it never fakes a sign-in. The email + password account on that copy is device-only (labelled on screen); answers stay preserved on the device. A legacy device-local account (CNIC username + password, recovery key, lockout) also still works on that copy; its saved data — applications, checklists, profile/CV, saved items, file checklist, scam checks, encrypted vault, interests — is kept **only in that browser on that device** (`localStorage`), with CNIC/mobile/Gmail as one-way hash + masked text and PBKDF2-hashed passwords.
- Universities search fetches the same public Hipo university directory live.
- Official updates shows the fixed official watchlist as direct links to the official pages (browsers cannot read most government pages directly), so fees/dates/rules are confirmed on the official page itself — no unverified NEW/CHANGED/CLOSED marks.
- Related research matches this system's own verified catalogue (official links only) and says so.

The same source also runs as a Muse web artifact, where the typed server actions (`server/src/actions.ts`), database and twice-daily official-updates engine run on the Muse space runtime. To rebuild the GitHub Pages files after changing the client: build the client, then run `node scripts/build-github-pages.mjs` (it writes the shell `index.html`, hashed `assets/app-*.js/css`, and photo/flag data-URI chunks `assets/gv-*.js` that stream in after first paint; the source photo files under `client/src/assets/` are binary and are not stored in this repository, so a fresh clone needs them restored before rebuilding the client).

No user data is in this repository: no database, no accounts, no uploaded documents and no secrets. Visa, scholarship and job information is taken from official sources and each listing carries its source link and last-checked date; rules change, so always verify on the official website.

## License

No open-source license is granted. All rights reserved by the repository owner. Please contact the owner before reusing this code.
