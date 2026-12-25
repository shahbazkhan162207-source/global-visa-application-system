# Backend — Global Visa Application System

This is **not front-end only**. The system has a real server backend
(typed actions + SQLite database) plus a local on-device mode for the
static GitHub Pages copy. Guidance only: no agent, no fees collected,
users apply and pay themselves on official websites.

## Architecture

| Layer | Where | Notes |
|---|---|---|
| Client | `client/src/` (React + TypeScript) | Country-first flow, eligibility first, 25 languages |
| Server actions | `server/src/actions.ts`, `server/src/auth.ts` | Typed RPC; every action has a request/response schema |
| Database | `server/src/schema.ts`, `drizzle/*.sql` | SQLite, forward-only migrations |
| Static fallback | `client/src/local-api.ts` | Same action names run locally on GitHub Pages; personal data stays on the device |
| Official updates | `refreshVisaUpdates` action | Fetches official feeds, stores verified entries with first-seen/changed/published dates |

## Data model

- `applications`, `checklist_items` — saved plans + document checklists,
  partitioned per account (`account_id`); legacy unowned rows stay hidden.
- `user_profile`, `saved_items`, `file_items`, `scam_checks` — profile/CV,
  saved scholarships/jobs, file checklist (metadata only — documents are
  never uploaded), scam-check history.
- `user_vault` — private notes, client-side encrypted ciphertext only.
- `user_account`, `user_sessions` — CNIC login accounts; CNIC/mobile/Gmail
  stored as one-way hash + masked text only, PBKDF2 passwords, hashed
  session tokens, lockout + recovery. (Open mode: login is optional;
  everything works without an account, Google is the only public option.)
- `visa_updates` — official updates feed with honest status
  (current/changed/closed), change notes and content signatures.
- `email_subscribers` (migration 0010) — consent-based email alerts:
  email + hash (dedupe) + masked (admin display), purpose, destination,
  nationality, eligibility `criteria_json`, automatic `group_key`
  (`purpose:destination`), status, consent timestamp, unsubscribe token hash.
- `followup_queue` (migration 0010) — grouped follow-up emails:
  subscriber, group, template, status, schedule, sent/error fields.

## Email follow-up groups (automatic)

1. User saves email alerts in **My Data** with explicit consent.
2. Server places them in group `purpose:destination`
   (e.g. `study:germany`) and queues a `welcome` follow-up.
3. Admin (owner only) sees group sizes and can queue a
   `deadline-reminder` for a whole group (`queueGroupFollowup`).
4. Unsubscribe uses the private token issued at subscribe time and
   cancels queued follow-ups.

**Honest limit:** queue rows stay `pending_provider` and **no email is
sent** until the owner connects an email provider at public launch.
Nothing is ever marked sent before it is sent.

## Admin panel

Owner-only (`ctx.viewer.isOwner`, enforced in the server action —
non-owners receive `isOwner: false` and no data). Shows account /
application / saved-item counts, subscriber counts, follow-up groups
with sizes, queue status, official-updates freshness, and launch-setup
status. Admin UI never shows plain subscriber emails.

## Launch setup — owner steps (not code)

These need the owner's own accounts/domain; they cannot be faked in code:

1. **Custom domain** — buy/connect the final domain, point DNS, enable HTTPS.
2. **Google login live** — create a Google developer (OAuth) app on that
   domain, add the redirect URI, put client ID/secret in server config.
   Until then the Google button shows an honest note and signs nobody in.
3. **Email provider** — connect a transactional email provider
   (verified sending domain, SPF/DKIM), then a sender worker drains
   `followup_queue` rows from `pending_provider` → `sent`/`failed`.
4. **Production database + backups** — persistent DB on the host,
   scheduled backups, changed admin passwords.

## Privacy rules (enforced in code)

- Per-account partitioning: one user never sees another's rows.
- No passport/CNIC numbers, bank details, passwords or OTPs are asked
  for or stored in plain text; documents are never uploaded.
- Email alerts exist only after explicit consent; unsubscribe any time.
- Guidance only — no partnership, commission, submission, or fee
  collection; Hajj/Umrah is never sold.

## Where things happen (plain words)

- **Profile kahan banti hai?** My Data page par "My profile" form
  (education, test scores, budget, preferences). Guest ka profile isi
  device/browser mein save hota hai; account login ho to server
  database mein usi account ke naam par (`user_profile` table).
- **Data kahan save hota hai?** Server database tables mein:
  users, profiles, applications, checklists, saved items, file
  checklist, updates, email subscribers/groups, follow-up queue.
  Har user ka data alag (privacy partition) — ek user doosre ka data
  kabhi nahi dekhta.
- **Admin kahan se login hoga?** Alag admin password hai hi nahi.
  Admin panel My Data mein sirf owner ko dikhta hai jab owner apni
  Muse se signed in ho (server `isOwner` check karta hai). Wahan
  users/profiles/applications counts, purpose ke hisaab se
  applications, masked subscribers, groups, queue aur official
  updates refresh button hai.
- **Developer ko access kaise milega?** (1) Code: GitHub repository
  par collaborator invite (owner GitHub settings se bhejta hai).
  (2) Yeh Space: Muse sharing se edit access. Password kabhi chat
  mein share nahi hota. Developer code/test data par kaam karta
  hai, asal user data par nahi.
- **Email security:** koi doosre ki email par subscription tabdeel
  nahi kar sakta; nayi subscription `pending_verification` rehti hai
  jab tak launch par email verification na ho. Fake sent kabhi nahi.
