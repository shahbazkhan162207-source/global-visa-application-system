# Viyora — Full-Software Automation

Goal (owner order, 30 Dec 2026): the whole software keeps running
by itself as much as safely possible, even when nobody is online.
This is **safe automation, not a 100%-no-review promise**: uncertain
eligibility/fee information is never auto-published.

## What runs automatically today

| Layer | How | Where |
|---|---|---|
| Official source registry | 44 fixed official watchlist pages + university directory source + 25 official-domain search queries, registered in `automation_sources` with last-checked / last-OK / HTTP status / consecutive failures | `refreshVisaUpdates`, Admin → Automation control room |
| Scheduled checks | Twice daily (~09:35 and ~22:21 PKT) as scheduled actions on this Space, plus page-open when the feed is over 12h stale, plus manual/admin Refresh | cron `global-visa-morning-refresh`, `global-visa-evening-refresh`; `App.tsx` stale check |
| Retry | Each watchlist page is fetched twice (one retry after a short pause); 404/410 is recorded as broken, not retried | `server/src/actions.ts` |
| Change detection | Meaningful signature (fees/dates/rule keywords only) → NEW / CHANGED with plain-words note; reference pages and >90-day announcements never NEW/CHANGED | `meaningfulSignature`, `neverNewOrChanged` |
| Closure | CLOSED only on the official page's own closure wording **or** a passed verified deadline (expired auto-close). Disappearing from search = archived "not in latest check", never closed | save step in `refreshVisaUpdates` |
| Duplicates | One row per canonical URL and per topic+country; dropped duplicates counted in the run log | dedupe step |
| Broken links / redirects | 404/410 → `broken_link` review item + registry `broken`; redirect to a different host → `redirect` review item. Never auto-fixed with a guessed URL | telemetry → `automation_review_items` |
| Guide/catalogue pipeline | New/changed/closed + verified-watchlist items become structured draft Guide cards: deadline row, applying-fee row, official-link row, source, last-checked. Extraction is explicit-only (`server/src/automation-core.ts`); missing exact fee/deadline reads "Check official page" | Updates page Guide cards; Admin review queue |
| Auto-publish rule | Only high-confidence structured items auto-publish (verified watchlist source + structured deadline/closure, page fetched OK). Eligibility/fee/threshold wording, fetch failures and unverified search finds go to the owner review queue (`decideReviewItem` approve/reject) | `classifyOfficialItem` |
| Matching users | Inbox matches each signed-in user's own interests/favourites/profile live. Verified/active email subscribers who consented get a deduped queued follow-up (`pending_provider` until the email provider is connected — never shown as sent). Pending-verification subscribers are never queued mail | `loadMyInbox`, email queue step |
| Run log + failure alerts | Every run writes `automation_runs` (trigger, sources OK/failed, search failures, duplicates, NEW/CHANGED/CLOSED, drafts, auto-published, emails queued, inbox matched, error). Failing sources with consecutive-failure counts show in the Admin control room; retry = next scheduled run, page-open check, or Admin Refresh | `getAutomationStatus` |
| University directory | Re-fetched and re-verified each run (counts in feed); 24h cache with stale fallback for search | `loadUniversities` |
| Catalogue deadlines | Client catalogue auto-closes passed deadlines (`effectiveStatus`/`isExpired`) and flags 45+ day stale records on the Updates log | `catalogue.ts`, `App.tsx` |

## What still needs a human (by design)

- Approving/rejecting review-queue items (eligibility, fees,
  ambiguous deadlines, broken links, redirects).
- Adding a brand-new country/programme to the curated catalogue
  with verified eligibility — automation drafts it, a human
  verifies it before it becomes a Guide listing.
- Owner launch setup: domain, Google/Apple developer apps, email
  provider. Nothing here buys anything or accepts terms.

## Launch: independent server automation (owner's own server)

No domain/package purchase is made by this code. When Shahbaz
launches on his own domain/server, run the same engine without
this Space:

1. **Timer/cron** — run the refresh twice daily plus a page-open
   stale check stays in the client. Example systemd timer or
   crontab (PKT), calling the deployed action endpoint with a
   server-side secret header (never in the browser):
   `35 9,22 * * * curl -fsS -X POST "$VIYORA_URL/actions" -H "content-type: application/json" -H "x-automation-secret: $AUTOMATION_SECRET" -d '{"action":"refreshVisaUpdates","args":{"trigger":"scheduled"}}'`
   Keep the endpoint secret-gated for scheduled calls; the public
   page-open/manual refresh stays burst-limited as today.
2. **Search dependency** — today official-domain search uses the
   hosting platform's web search (`ctx.tool.web_search`). On an
   independent server, replace that one call with a search API the
   owner chooses (API key in server env only, e.g.
   `SEARCH_API_KEY`), keeping the same 25 registered queries and
   the official-domain allowlist (`isOfficialUrl`). If search is
   down, the watchlist still runs and the run log says `partial`.
3. **Database + backup** — SQLite file; nightly online backup
   (`VACUUM INTO 'backup-YYYY-MM-DD.db'`), keep copies off-host,
   test a restore before launch. Migrations are forward-only.
4. **Monitoring** — poll `getSystemStatus` (public automation
   summary: sources OK/failed, last run status/time, pending
   review). Alert the owner when: last run is `failed`, no `ok`/
   `partial` run for >30h, a source reaches 3+ consecutive
   failures, or pending review items are older than 7 days.
5. **Email** — connect the provider + verify SPF/DKIM/DMARC;
   only then drain `followup_queue` rows in `pending_provider`,
   honouring unsubscribe tokens. Until then nothing is sent.
6. **Retry policy** — in-run retry once per official page;
   failed runs retry at the next scheduled slot (no tight loop
   against official sites). Respect official sites: fixed
   watchlist + capped search, honest user-agent, no scraping
   beyond the registered pages/queries.

## Honest limits

- Official sites can block automated fetches (403/reset); those
  sources show their last verified note and a failure count —
  they are never marked closed for that reason.
- Search can miss a brand-new announcement between runs; the
  fixed watchlist is the safety net for known programmes.
- Extraction never invents a fee/deadline/link. If it is not
  explicit in official text, the card says "Check official page"
  and the item waits for review.

## Self-improving loop (30 Dec 2026)

Loop: official data ikatha → tabdeeli samjho (signature diff) →
structured draft banao → test/classify karo → pakki (high-confidence
verified) auto-publish, shak wali review queue → users ka result
dekho (anonymous counts) → ghalti/kamyabi se seekho → agla check
behtar (learned check priority + search rotation).

Learning inputs, privacy ke saath — sirf counts/patterns, personal
data kabhi nahi (`automation_signals`, day-level, allowlisted keys,
server drops identity-shaped keys; user opt-out in Quality panel):

- users kahan phanste/Back karte hain (`back:<tab>`, `tab:<tab>`)
- kya search karte hain aur nahi milta (`search_gap:<words>`)
- kaun se official sources zyada tabdeel hote / link toot-te hain
  (`change_count`, `consecutive_failures` in the registry)
- kaun si updates click/save/apply hoti hain (category counts)
- kaun si ghalti dobara hoti hai (repeated review-queue kinds →
  suggested rule/test learning, `needs_review`)
- marketing mein kaun sa content asal users lata hai
  (`marketing:<utm/ref bucket>` arrival counts)

Every learning is logged (`automation_learnings`) with evidence
counts, action taken, test result and rollback. Only safe config
learning applies itself (check priority for changing/failing
sources; rollback in Admin resets it). **Code, content, eligibility
and fees are never self-edited live** — those learnings wait for
owner/developer review with a suggested test.

### Honest dependency split — no "saari life baghair kharch" guarantee

- **Hamesha khud chalega (server/hosting zinda ho to):** scheduled
  official checks, change detection, draft Guide cards, review
  queue, expired auto-close, inbox/email queueing, run log,
  aggregate-signal learning + check-priority adaptation. Yeh
  deterministic software hai, AI credits nahi mangta.
- **AI credits par depend karega:** nayi country/programme ki gehri
  research, eligibility ki insani-satah verification, catalogue
  mein naya verified content likhna, design/UX behtari, aur
  review-queue ki mushkil cheezon ka faisla. Credits ruken to
  software chalta rahega, lekin naya verified content slow ho
  jayega.
- **Review/server kharch mangega:** owner approval for uncertain
  items; launch par domain/hosting, search API, email provider,
  Google/Apple developer accounts — sab Shahbaz ki approval aur
  kharch se, kabhi khud nahi.

## 31 Dec 2026 strengthening

- **University directory snapshot in the database**
  (`university_directory_snapshot`, migration 0017): every verified
  directory fetch replaces the one-row snapshot (source URL, fetched
  time, record/country counts, checksum, payload). If the source is
  unreachable on a cold start, search serves the last verified
  snapshot, honestly marked stale; a checksum/count mismatch is
  never served. Snapshot writes are best-effort and can never break
  a live search.
- **Jobs updates, daily**: 8 more official job search queries
  (BEOE/OEC new demands, EURES vacancies, NHS Jobs, Canada Job
  Bank, Make it in Germany, Japan SSW / Korea EPS, Gulf/Ireland
  portals) plus 4 official job-portal watchlist entries (BEOE
  Foreign Jobs, EURES, OEC EPS, NHS Jobs). Search rotation now
  covers all registered queries across the two daily runs.
  Fee-demanding "job" text (pay agent/personal account/WhatsApp)
  is dropped in the refresh before it can reach the feed
  (`isScamJobText`). Job cards show employer/official source,
  salary only when the official text states it, a sponsorship
  label that never promises sponsorship, numbered apply steps and
  a scam warning.
- **Alag alag update areas**: Study / Jobs / Visit / Business /
  Family-Spouse / Medical / Transit / Hajj-Umrah / Visa Rules &
  Fees / Universities (`client/src/update-areas-core.ts`). One
  area per item, stored category first; the user selects an area
  and sees only that area (feed, archived and Guide cards alike).
- **Learning loop**: a submitted university search with no result
  anywhere becomes one anonymous `search_gap:uni …` count, so the
  learnings can suggest the missing alias/catalogue entry for
  review. Signal counts are atomic upserts on the
  (day, signal_key) unique index — no duplicate rows, no lost
  counts under concurrency.
- **Database**: Apple subject hash now has the same unique index
  as Google/platform/CNIC/Gmail hashes (migration 0017, forward
  only). Backup/restore and migration-safety notes stay in
  BACKEND.md / the launch section above; user export/delete lives
  in My Data. No raw database download endpoint exists by design.
