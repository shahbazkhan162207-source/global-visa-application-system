# Backend — Viyora

This is **not front-end only**. Viyora has a real server backend
(typed actions + SQLite database), an owner-only admin panel, and a
local on-device mode for the static GitHub Pages copy. Guidance
only: no agent, no fees collected, users apply and pay themselves
on official websites.

## Login rule (27 Dec 2026)

**Steps first, login in the middle.** Home country, purpose,
destination and eligibility answers come first — no login wall at
the start. Before the Guide/result, login is compulsory ("bas ek
login aur mera result tayyar"). Answers are preserved across the
login screen and a reload; after login the exact Guide opens.

On login the database saves: the login identity, the profile
details from the answers, home country, purpose, destination,
field/level/category interest, eligibility answers, budget/tests
where given, the automatic interest group (e.g. `study:germany`),
and the user's alert consent (opt-in only). Anything saved on the
device before login **merges into the account** (`mergeDeviceData`,
deduplicated, nothing deleted).

## Architecture

| Layer | Where | Notes |
|---|---|---|
| Client | `client/src/` (React + TypeScript) | Country-first flow, eligibility first, 25 languages, mid-flow login gate (`login-gate.tsx`) |
| Server actions | `server/src/actions.ts`, `server/src/auth.ts` | Typed RPC; every action has request/response schemas and validation |
| Shared guards | `server/src/guards.ts` | Real dates, secret-key refusal in saved JSON, per-account caps, constant-time compare, burst rate limits |
| Database | `server/src/schema.ts`, `drizzle/*.sql` | SQLite, forward-only migrations (0001–0013), composite indexes per account/group |
| Static fallback | `client/src/local-api.ts` | Same action contract locally on GitHub Pages; device-only email account (labelled) + honest Google launch note, never a fake login |
| Official updates | `refreshVisaUpdates` action | Official feeds, verified entries with first-seen/changed/published dates |

## Identity model (one `user_account` table, four providers)

- **`email`** — the working sign-in TODAY, in every environment
  (no hosting identity and no Google app needed): email +
  password account created at the mid-flow gate
  (`createEmailAccount` / `loginWithEmail` in `server/src/auth.ts`,
  form in `client/src/email-auth.tsx`). Email stored hashed +
  masked only, password PBKDF2-hashed, lockout after repeated
  failures, one-time recovery key shown at signup
  (`resetEmailPasswordWithRecoveryKey`). Account, session and
  interest rows are created in the database on login; reload
  persists; sign-out revokes the session. On the static GitHub
  Pages copy the same form makes a device-only account (labelled
  in the UI) because that copy has no server database.

- **`google`** — public-launch login. The browser obtains a Google
  ID token (Google Identity Services); the server verifies the
  RS256 signature against Google's JWKS and checks issuer,
  audience (client ID), expiry, subject and verified email.
  Subject id and email are stored hashed, email also masked,
  display name kept for the signed-in UI. **No password is stored.**
  Until the owner creates the Google developer app and sets the
  public client ID (`client/src/auth-config.ts` +
  `server/src/auth.ts`, same value), Google login honestly refuses
  and the button shows the launch note — nobody is faked signed in.
- **`platform`** — the current hosting environment's verified
  signed-in identity, so login genuinely works and is testable
  before the Google app exists. Subject stored hashed only.
- **`password`** — legacy CNIC + password accounts (CNIC is a
  username only, format-checked, never NADRA-verified; CNIC/mobile/
  Gmail hash + masked only; PBKDF2 passwords; lockout; recovery
  key). SMS/email code recovery stays honestly disabled until a
  provider is connected — no undelivered codes are generated.

Identity matching is by hashed subject only; an email address
alone never links or takes over an account. Sessions are random
tokens stored hashed, capped at 20 live sessions per account,
expire, and are revocable (sign out everywhere; password change
signs out every other session). Login persists across reloads;
explicit sign-out never auto-logs-in again.

## Data model

- `user_account`, `user_sessions` — identities and sessions above.
- `user_interests` (migration 0013) — purpose, destination, home
  country, `group_key`, answer details JSON, alert consent;
  unique per account + group.
- `applications`, `checklist_items` — saved plans + document
  checklists, partitioned per account (`account_id`); legacy
  unowned rows stay hidden from everyone.
- `user_profile`, `saved_items`, `file_items`, `scam_checks` —
  profile/CV, saved options, file checklist (metadata only —
  documents are never uploaded), scam-check history.
- `user_vault` — private notes, client-side encrypted ciphertext
  only; the server cannot read them.
- `visa_updates` — official updates with honest status
  (current/changed/closed), change notes, content signatures.
- `email_subscribers`, `followup_queue` — consent-based alerts:
  email + hash (dedupe) + masked (admin display), automatic
  `group_key`, consent timestamp, unsubscribe token hash; queue
  rows stay `pending_provider` until the owner connects a provider.

Every personal query is account-scoped server-side. Saved JSON is
validated and refused if it carries secret-bearing keys (passport
number, CNIC, IBAN, card, OTP, PIN…). Per-account caps and burst
rate limits stop abuse. Export and delete-my-data cover every
personal table, including interests.

## Admin panel

Owner-only (`ctx.viewer.isOwner`, enforced in the server action —
non-owners receive `isOwner: false`, zero personal counts, and only
public updates totals). Aggregate queries only: account /
application / profile / saved / interest counts, interest groups,
subscriber counts, follow-up groups and queue, recent masked
subscribers and application purpose/destination/stage, updates
freshness, launch-setup status. Plain emails, profile answers and
notes are never loaded for admin. There is no separate admin
password to leak.

## Email follow-up groups (automatic)

1. At login (or in My Data) the user may consent to deadline
   alerts for their interest group.
2. The server places them in group `purpose:destination` and
   queues follow-ups; admin can queue a group reminder.
3. Unsubscribe uses the private token and cancels queued mail.

**Honest limit:** no email is sent or marked sent until the owner
connects an email provider and verifies the sending domain
(SPF/DKIM/DMARC) at launch.

## Checks

- `bun run typecheck` — strict TypeScript, client + server.
- `bun run test` — guard unit tests (dates, secret keys, masking,
  constant-time compare, caps).
- `bun run check` — repo hygiene: no hard-coded secrets, no
  plain-http official links, no console junk, no TODO markers.

## Launch setup — owner steps (not code)

Exact steps and config names: `LAUNCH-CHECKLIST.md` and
`.env.example`. In short: (1) custom domain + HTTPS hosting,
(2) Google developer app → set the public client ID in client +
server config, (3) email provider + domain verification,
(4) production database with scheduled backups. Backup/restore:
the database is one SQLite file — back it up with SQLite's online
backup (`VACUUM INTO`) on a schedule, keep copies off-host, and
test a restore before launch; migrations are forward-only, so a
restore plus the current code always matches.

## Full-software automation (30 Dec 2026)

See `AUTOMATION.md` for the complete picture. In short: an official
source registry (`automation_sources`: 44 watchlist pages + university
directory + 25 official-domain search queries), twice-daily scheduled
`refreshVisaUpdates` runs plus page-open stale checks, one in-run
retry per official page, duplicate dropping, broken-link (404/410)
and cross-host redirect detection, expired-deadline auto-close,
structured draft Guide cards (deadline/fee/official-link rows,
explicit-only extraction in `server/src/automation-core.ts`), a
review queue (`automation_review_items`) where uncertain
eligibility/fee items wait for owner approval, auto-publish only for
high-confidence structured verified items, matching-user inbox +
consented email queueing, and a per-run log (`automation_runs`)
shown in the Admin automation control room with failure alerts.
Launch on the owner's own server: cron/systemd timer, search API
key in server env, SQLite `VACUUM INTO` backups, `getSystemStatus`
monitoring — exact steps in `AUTOMATION.md`. No purchase, account or
terms acceptance is made by this code.
