# Global Visa Application System

A global **self-apply guidance system** for **Study, Job, Visit and Hajj/Umrah** visas.

The idea is simple: remove the agent from the middle. The system shows you, step by step, what to do — and you apply and pay **yourself, directly on the official website** of the country, university, employer or authority.

> **Guidance only.** This software does not submit applications, does not collect application fees or documents, and does not guarantee any visa, scholarship or job. Always confirm fees, deadlines and rules on the official website before you apply or pay.

## How it works

One question per screen, big clear buttons:

1. **What do you want?** — Study / Job / Visit / Hajj & Umrah
2. **Continent**, then **country** (each country opens with its own flag theme)
3. For Study: **funding type** (Fully Funded, Partially Funded, Tuition-Free, Scholarship/Discount, Self-Funded, or Show All)
4. **Universities arranged by field** — Computer/IT/AI, Medical & Health, Engineering, Business & Finance, Law, Natural Sciences, Agriculture & Food, Architecture & Design, Arts/Education, Hospitality & Tourism
5. Your **exact sub-field** (for example Medical → Dentist), then a separate **Guide page** with the official link, documents, fees and next steps

Detail-entry forms open in popups, so pages stay clean and to the point.

## Features

- **Study** — scholarships and university routes with official links, funding type, deadlines and eligibility warnings (including "not open to Pakistan" and discontinued programmes, so nobody wastes time on a closed door)
- **Jobs** — work routes by country and field, with official sources
- **Visit** — visit-visa guidance by country
- **Hajj & Umrah** — its own separate page, with official sources (for example Pakistan's Hajj portal and Nusuk)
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
client/src/     React app (screens, flow, catalogue data, languages, theme)
server/src/     Typed server actions, account auth, database schema
drizzle/        SQLite migrations
space.json      App metadata
package.json    Dependencies and build scripts
```

## Running it

This is the source snapshot of a Muse web artifact. It runs on the Muse space runtime, which provides the `@hatch/space-sdk` package, the database and the action hosting — that runtime is not included in this repository, so a plain clone will not start on its own. The application code itself (client, server actions, schema, migrations) is all here.

No user data is in this repository: no database, no accounts, no uploaded documents and no secrets. Visa, scholarship and job information is taken from official sources and each listing carries its source link and last-checked date; rules change, so always verify on the official website.

## License

No open-source license is granted. All rights reserved by the repository owner. Please contact the owner before reusing this code.
