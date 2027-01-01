# Viyora — Public Launch Checklist

Honest split: **(A) built and verified in code** vs **(B) owner-only
steps** that need Shahbaz's own money/identity/accounts. Nothing in (B)
is faked as live anywhere in the product.

## (A) Built / verified now

- [x] **Backend**: typed server actions + SQLite database
  (`server/src/actions.ts`, `server/src/auth.ts`, `server/src/schema.ts`,
  migrations `drizzle/0001`–`0014`).
- [x] **Per-user partition**: every personal row carries `account_id`;
  guests get only public data; legacy unowned rows stay hidden; one
  user can never read/edit/delete another's rows (enforced in every
  personal action, not just hidden in UI).
- [x] **Optional login** (29 Dec 2026 rule, supersedes the 27 Dec
  compulsory mid-flow login): the full software, Guide and tools work
  without login. Login is offered for its benefits only — updates /
  deadline alerts, data saved in the account across devices,
  Favourites/tools in the account, in-account mailbox for matching
  updates. Guest saves stay on the device and merge into the account
  at login; signed-in data gives the Guide per that data every time
  (edit/update or start new). Google ID-token verification is
  implemented server-side (JWKS signature, issuer, audience, expiry,
  verified email). **Working sign-in today is the email + password
  account** (`createEmailAccount`/`loginWithEmail`, recovery key,
  lockout): account + session + interest are created in the database,
  reload persists, sign-out revokes, and per-user partition was
  tested with two TEST accounts (each saw only its own interest)
  then cleaned. Platform-account login also works where the hosting
  environment has a signed-in identity. Live Google sign-in waits
  for (B2) and Apple sign-in for the Apple Developer steps below;
  neither button is presented as working until then — never faked.
  Update emails send only once the email provider in (B3) is
  connected.
- [x] **Dedicated Work routes with 2027 thresholds** (29 Dec 2026):
  Denmark (SIRI), Germany EU Blue Card, Netherlands HSM/Blue Card,
  UK Graduate, Belgium (region-wise Flanders/Wallonia/Brussels
  thresholds, Brussels basic-remuneration + regional-approval
  caveat), Austria (EU Blue Card €57,791/yr across 14 payments;
  Red-White-Red other key workers €3,705/mo plus special payments,
  from 1 Jan 2027, old 2026 figures labelled) and Poland (PLN
  4,950/mo from 1 Jan 2027 any hours/contract type, hourly PLN
  32.30, updated-contract/annex warning on card + Guide, EU Blue
  Card 150% rule only — 2027 amount unpublished). Same figures on
  card, Guide, Compare, Timeline, fee route, deadline+fee box and
  step-by-step official links; salary thresholds are never labelled
  applying fees; strict country-scope (matrix tests). Sources and
  caveats recorded in `DATA-PLAN.md`.
- [x] **Admin panel**: owner-only (`ctx.viewer.isOwner` checked on the
  server; non-owners get `isOwner: false`, zero personal counts and
  only public updates totals). Aggregate counts incl. saved
  interests + interest groups, applications by purpose, masked
  subscribers, automatic groups, queue status, updates freshness,
  launch-setup status. Plain emails/answers/notes never loaded.
- [x] **Email alerts**: explicit consent only, automatic groups
  (`purpose:destination`), verification queued, unsubscribe by private
  token cancels queued mail, existing subscriptions cannot be
  overwritten/enumerated by unauthenticated callers, queueing is
  idempotent (no duplicates). **No email is sent or marked sent**
  until the provider in (B) is connected — rows stay
  `pending_provider`.
- [x] **Official updates**: fixed official watchlist + official-domain
  search, twice-daily refresh, honest NEW/CHANGED/CLOSED marks,
  country-first cards, expired/closed separated. Fees/deadlines shown
  only where verified, otherwise "check official".
- [x] **Export / delete**: export downloads the user's own data as
  JSON; delete removes the account's own rows only (device + server),
  with confirmation.
- [x] **Privacy / Terms / Help**: in-app Privacy & Security, Terms,
  Help/FAQ, scam checker. Documents are scanned/built on-device only;
  passport/CNIC/bank numbers are never stored or sent.
- [x] **Security**: input validation + size limits on every action,
  real calendar dates, secret-bearing JSON keys refused, per-account
  caps, burst rate limits (login, search, research, email), PBKDF2
  password hashing, hashed session/unsubscribe tokens, constant-time
  secret comparison, session cap + revocation, login lockout,
  recovery key, SMS/email recovery honestly disabled (no
  undelivered codes), all official links HTTPS, no secrets in the
  repository (`bun run check` + `bun run test` green).
- [x] **Performance**: parallel dashboard queries, database indexes
  (migrations 0011–0014, incl. fixed composite indexes), paginated university search, cached
  university directory (24h) with stale fallback, lazy country
  photos, small first load. Honest limit: first-open speed and very
  high traffic depend on the visitor's internet/phone and the host —
  no 0.01s guarantee is claimed anywhere.
- [x] **SEO/meta**: title, description, Open Graph, Twitter card,
  robots, theme-color, inline brand favicon. Error boundary with a
  plain-words reload screen; empty states throughout.
- [x] **Mobile**: phone-first layout, Back/Home on every step, Hajj/
  Umrah separate, 8 categories, 25 languages.
- [x] **System status card** (My Data): shows live backend/database
  state and the remaining owner steps, honestly.

## (B) Owner-only steps (Shahbaz) — exact instructions

Nothing below has been bought or created. Do them in this order.

### 1. Custom domain (~$28–32 first year for viyora.io — confirm at checkout)
1. Buy the domain in Shahbaz's own registrar account (e.g. Cloudflare
   Registrar / Namecheap). `viyora.com` was premium/registered;
   `viyora.io` was quoted ~$28–32 for the first year — **confirm the
   final price and renewal price at checkout before paying**.
2. Point DNS to the production host, enable HTTPS (free certificate
   from the host/Cloudflare), force HTTPS redirect.
3. Set the canonical site URL in the host config; re-check OG/meta.

### 2. Google login (free, needs the domain first)
1. Google Cloud Console → create project "Viyora".
2. APIs & Services → OAuth consent screen: External, app name Viyora,
   support email, privacy-policy + terms URLs on the live domain.
3. Credentials → OAuth client ID (Web application): authorized
   JavaScript origin `https://<domain>` (this app uses Google
   Identity Services ID tokens, so no redirect URI and no client
   secret are needed).
4. Set the **same public client ID** in `client/src/auth-config.ts`
   (`GOOGLE_CLIENT_ID`) and `server/src/auth.ts`
   (`GOOGLE_CLIENT_ID`), rebuild and redeploy. The client ID is
   public; never put a client secret in code, GitHub, or chat. On a
   self-hosted deployment use the env names in `.env.example`
   (`SITE_URL`, `GOOGLE_CLIENT_ID`, `EMAIL_PROVIDER_API_KEY`,
   `EMAIL_FROM`) instead of constants.
5. Test on a real phone: full flow and Guide work WITHOUT login
   (guest), then Google sign-in → same Guide/data, interest saved,
   reload stays signed in, sign-out works, guest data merged.

### 3. Email provider (free tier first)
1. Create a transactional email account (e.g. Resend / Brevo / SES) in
   Shahbaz's name.
2. Verify the sending domain: add the SPF + DKIM DNS records the
   provider gives; add a DMARC record.
3. Put the API key in server environment config only.
4. Developer then enables the sender worker: it drains
   `followup_queue` (`pending_provider` → `sent`/`failed`), sends the
   queued `verify-email` messages first, and only verified subscribers
   become `active`. Test with Shahbaz's own email before any group send.

### 4. Production host + backups
1. Persistent database on the host (not ephemeral disk).
2. Scheduled automatic backups (daily) + one manual restore test.
3. Change any default/admin passwords; keep them in a password
   manager, never in chat.

### 5. Launch-day checks (30 minutes, on a real phone)
- Open the domain fresh: brand, home, all 8 categories, Hajj separate.
- Do the full flow and open the Guide WITHOUT login (guest must
  work end to end); then sign in with Google; confirm the same
  Guide/data, guest saves merged into the account, the interest is
  saved, reload stays signed in, sign-out works, and each account
  sees only its own data.
- Subscribe to email alerts with a test email; verify; unsubscribe.
- Admin panel as owner; confirm counts and queue.
- Check one official link, fee and deadline against the official site.

## Costs summary (known)
- Domain viyora.io: ~$28–32 first year (confirm at checkout; renewal
  may differ). Nothing else above requires payment to start: Google
  OAuth is free, email free tiers cover early volume, HTTPS is free.

## Daily supervisor research (27 Dec 2026 standing direction)
24/7 shifts must research university supervisors daily: add new
verified official-profile supervisors, re-check accepting/funding
status changes, fix dead profile links, expand universities/fields
beyond CS, and report meaningful additions. Official profiles only;
email only where university publicly lists it; accepting/funding
only where official page states it, else "check official".

## Mobile install + Apple login (29 Dec 2026)

- [ ] Android/iPhone install already works as a PWA (home-screen icon, full-screen). Test on a real Android Chrome and iPhone Safari after public launch: Install/Add to Home Screen, icon, standalone open, offline shell message.
- [ ] Signed Android APK/AAB (only if wanted): build with Capacitor or Trusted Web Activity, sign with the owner's own Android signing key (keep it safe — losing it blocks updates), Play Console account if publishing. Never distribute an unsigned/fake APK.
- [ ] iPhone App Store app (only if wanted): Apple Developer Program enrolment, Xcode/App Store Connect, signing/provisioning, App Store review. Until then Safari Add to Home Screen is the iPhone install.
- [ ] Sign in with Apple: enrol in Apple Developer Program → App ID with Sign in with Apple → Services ID for the public domain → verify domain with Apple → register exact return URL → set Services ID in `server/src/auth.ts` (`APPLE_CLIENT_ID`) and `client/src/auth-config.ts` (`APPLE_CLIENT_ID`, `APPLE_REDIRECT_URI`) → test real Apple sign-in, private-relay email, sign-out, and that email/Google login still work. Keep the Apple .p8 key/Team secrets out of client code and chat.

## Developer package (29 Dec 2026)

- [x] Fresh code ZIP from the latest source:
  `viyora-developer-package-2026-12-29.zip` (owner-held, attachable
  for sharing with a developer). Contains frontend (`client/`),
  backend (`server/src/`), database schema + migrations
  (`server/src/schema.ts`, `drizzle/0001`–`0014`), tests, scripts,
  static GitHub Pages build, and docs (`README.md`, `BACKEND.md`,
  `SECURITY.md`, `DEVELOPER-REVIEW.md`, `LAUNCH-CHECKLIST.md`,
  `DATA-PLAN.md`, `.env.example` placeholders only).
- [x] Secret scan before zipping: no `app.db`/`.db`, no `.env`, no
  keys/passwords/tokens, no user data, no `node_modules`/caches.
- [ ] Developer note: some dependencies in `package.json` are
  `file:`-pinned to the owner's build environment; replace with
  normal npm versions for public-launch hosting.
- [ ] After any further code change, regenerate the ZIP from the
  latest source and re-run the secret scan before sharing again.

## Automation (30 Dec 2026)

- [x] **Whole-software automation**: official source registry
  (44 watchlist pages + university directory + 25 search queries),
  twice-daily scheduled refresh + page-open stale check, retry,
  duplicate/broken-link/redirect checks, expired auto-close,
  structured draft Guide cards, owner review queue for uncertain
  eligibility/fee items, auto-publish only for high-confidence
  structured verified items, matching inbox/email queue, admin
  run log + failure alerts. Detail: `AUTOMATION.md`.
- [ ] **Owner server at launch**: cron/systemd timer for
  `refreshVisaUpdates` (secret-gated), search API key in server
  env, nightly SQLite backup + restore test, monitoring alerts
  on failed/stale runs. Steps in `AUTOMATION.md`; nothing bought.
