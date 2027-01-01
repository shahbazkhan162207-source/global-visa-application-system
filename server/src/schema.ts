import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Per-user partitioning (20 Dec 2026 privacy fix): every personal row
// carries account_id. NULL = legacy unowned row from before accounts
// were partitioned — it is never shown to guests or other accounts and
// is never deleted by another account; it stays hidden until an owner
// claim/migration is built.
export const applications = sqliteTable("applications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id"),
  nationality: text("nationality").notNull(),
  residence: text("residence").notNull(),
  destination: text("destination").notNull(),
  purpose: text("purpose").notNull(),
  profileJson: text("profile_json").notNull().default("{}"),
  readinessScore: integer("readiness_score").notNull().default(0),
  stage: text("stage").notNull().default("preparing"),
  targetDate: text("target_date"),
  appointmentDate: text("appointment_date"),
  notes: text("notes").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const checklistItems = sqliteTable("checklist_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id"),
  applicationId: integer("application_id").notNull(),
  label: text("label").notNull(),
  detail: text("detail").notNull().default(""),
  done: integer("done").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const userProfile = sqliteTable("user_profile", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id"),
  dataJson: text("data_json").notNull().default("{}"),
  cvJson: text("cv_json").notNull().default("{}"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const savedItems = sqliteTable("saved_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id"),
  kind: text("kind").notNull(),
  refId: text("ref_id").notNull(),
  title: text("title").notNull(),
  deadline: text("deadline"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const fileItems = sqliteTable("file_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id"),
  name: text("name").notNull(),
  category: text("category").notNull().default("Other"),
  status: text("status").notNull().default("needed"),
  expiryDate: text("expiry_date"),
  note: text("note").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const scamChecks = sqliteTable("scam_checks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id"),
  title: text("title").notNull(),
  verdict: text("verdict").notNull(),
  answersJson: text("answers_json").notNull().default("{}"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Client-side encrypted private notes vault. The server only ever holds
// ciphertext produced in the user's browser with their own PIN — it cannot
// read the contents, and a forgotten PIN cannot be recovered by us.
export const userVault = sqliteTable("user_vault", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id"),
  ciphertext: text("ciphertext").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// One users table for every login method (login optional since
// 29 Dec 2026 — guests use everything; login adds updates and
// account-saved data):
// - "google": public launch login. Identity is Google's subject id,
//   stored only as a one-way hash; email hash + masked, display name
//   for the signed-in chip. No password is ever stored for Google users.
// - "platform": the signed-in account of the current hosting
//   environment (Muse), so login works and is testable before the
//   owner's Google developer app exists. Subject id hashed the same way.
// - "password": legacy CNIC + password accounts (CNIC is a username
//   only, format-checked, never NADRA-verified, hash + masked only).
// Multi-account: one row per person. Every personal row in the other
// tables carries account_id pointing here; sessions carry account_id;
// a session without an account (legacy) unlocks nothing.
export const userAccount = sqliteTable("user_account", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  authProvider: text("auth_provider").notNull().default("password"),
  googleSubjectHash: text("google_subject_hash"),
  appleSubjectHash: text("apple_subject_hash"),
  platformSubjectHash: text("platform_subject_hash"),
  emailHash: text("email_hash"),
  emailMasked: text("email_masked"),
  displayName: text("display_name").notNull().default(""),
  lastLoginAt: integer("last_login_at", { mode: "timestamp_ms" }),
  cnicHash: text("cnic_hash"),
  cnicMasked: text("cnic_masked").notNull().default(""),
  mobileHash: text("mobile_hash"),
  mobileMasked: text("mobile_masked").notNull().default(""),
  passwordSalt: text("password_salt"),
  passwordHash: text("password_hash"),
  recoveryKeyHash: text("recovery_key_hash"),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
  recoveryCodeHash: text("recovery_code_hash"),
  recoveryCodeExpires: integer("recovery_code_expires", { mode: "timestamp_ms" }),
  recoveryAttempts: integer("recovery_attempts").notNull().default(0),
  gmailHash: text("gmail_hash"),
  gmailMasked: text("gmail_masked"),
  gmailVerified: integer("gmail_verified").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// What the signed-in user is interested in, saved when they choose
// to log in (and refreshed whenever they finish the steps again): purpose,
// destination, home country, their eligibility answers in details_json,
// and the automatic matching group (e.g. study:germany) used for
// deadline follow-ups. One row per account + group. alert_consent is
// the user's explicit opt-in for follow-up emails; without it the
// interest is saved for their own Guide only and nobody emails them.
export const userInterests = sqliteTable("user_interests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id").notNull(),
  purpose: text("purpose").notNull(),
  destination: text("destination").notNull().default(""),
  homeCountry: text("home_country").notNull().default(""),
  groupKey: text("group_key").notNull(),
  detailsJson: text("details_json").notNull().default("{}"),
  alertConsent: integer("alert_consent").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const userSessions = sqliteTable("user_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id"),
  tokenHash: text("token_hash").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const visaUpdates = sqliteTable("visa_updates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  snippet: text("snippet").notNull().default(""),
  url: text("url").notNull(),
  source: text("source").notNull().default(""),
  category: text("category").notNull().default("visa"),
  status: text("status").notNull().default("current"),
  fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  // Exact announcement timeline: when this official item was first seen,
  // and when its content last changed (or it closed). Null on old rows.
  firstSeenAt: integer("first_seen_at", { mode: "timestamp_ms" }),
  changedAt: integer("changed_at", { mode: "timestamp_ms" }),
  // Official publication date when the source states one (separate from
  // first-seen-here). Null = source did not state a date; never guessed.
  publishedAt: integer("published_at", { mode: "timestamp_ms" }),
  // Plain-words explanation of a CHANGED/CLOSED/archived mark.
  changeNote: text("change_note").notNull().default(""),
  // Meaningful-content signature (fees/dates/rules keywords) used to
  // decide CHANGED — snippet rotation/dynamic counts never mark CHANGED.
  contentSignature: text("content_signature").notNull().default(""),
});

// Email deadline alerts (launch backend, 25 Dec 2026). A row exists
// only after explicit consent in the UI. The plain email is stored
// because follow-up mail cannot be sent to a hash; hash = dedupe,
// masked = admin display (admin never sees plain emails in the UI).
// group_key = purpose:destination slug — automatic follow-up groups.
// No mail is sent until the owner connects an email provider at
// launch; queue rows honestly stay "pending_provider" until then.
export const emailSubscribers = sqliteTable("email_subscribers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  emailHash: text("email_hash").notNull(),
  emailMasked: text("email_masked").notNull(),
  purpose: text("purpose").notNull().default("study"),
  destination: text("destination").notNull().default(""),
  nationality: text("nationality").notNull().default(""),
  criteriaJson: text("criteria_json").notNull().default("{}"),
  groupKey: text("group_key").notNull(),
  status: text("status").notNull().default("active"),
  consentAt: integer("consent_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  unsubscribeTokenHash: text("unsubscribe_token_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const followupQueue = sqliteTable("followup_queue", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  subscriberId: integer("subscriber_id").notNull(),
  groupKey: text("group_key").notNull(),
  templateKey: text("template_key").notNull(),
  status: text("status").notNull().default("pending_provider"),
  scheduledAt: integer("scheduled_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  sentAt: integer("sent_at", { mode: "timestamp_ms" }),
  error: text("error").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});


// Account inbox read state (29 Dec 2026): one row per account +
// official-update key the user has opened/marked read in their own
// mailbox. Matching itself is computed from the user's own interests,
// favourites and profile against real visa_updates rows — no invented
// messages are stored here.
export const inboxReads = sqliteTable("inbox_reads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id").notNull(),
  updateKey: text("update_key").notNull(),
  readAt: integer("read_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Full-software automation layer (30 Dec 2026): the official source
// registry, every automation run's log, and the draft/review queue.
// Uncertain official information (eligibility, fees, ambiguous
// deadlines, broken/redirected links) is queued here for owner
// review and is NEVER auto-published as a Guide card; only
// high-confidence structured official changes auto-publish.
// No personal data lives in these tables.
export const automationSources = sqliteTable("automation_sources", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  url: text("url").notNull(),
  title: text("title").notNull(),
  source: text("source").notNull().default(""),
  category: text("category").notNull().default("visa"),
  kind: text("kind").notNull().default("watchlist"),
  enabled: integer("enabled").notNull().default(1),
  openUntil: text("open_until"),
  verifiedAt: text("verified_at"),
  lastCheckedAt: integer("last_checked_at", { mode: "timestamp_ms" }),
  lastOkAt: integer("last_ok_at", { mode: "timestamp_ms" }),
  lastStatus: text("last_status").notNull().default("never_checked"),
  httpStatus: integer("http_status"),
  finalUrl: text("final_url").notNull().default(""),
  consecutiveFailures: integer("consecutive_failures").notNull().default(0),
  lastSignature: text("last_signature").notNull().default(""),
  changeCount: integer("change_count").notNull().default(0),
  priority: integer("priority").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const automationRuns = sqliteTable("automation_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  trigger: text("trigger").notNull().default("manual"),
  status: text("status").notNull().default("running"),
  startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
  sourcesChecked: integer("sources_checked").notNull().default(0),
  sourcesOk: integer("sources_ok").notNull().default(0),
  sourcesFailed: integer("sources_failed").notNull().default(0),
  searchQueries: integer("search_queries").notNull().default(0),
  searchFailed: integer("search_failed").notNull().default(0),
  duplicatesDropped: integer("duplicates_dropped").notNull().default(0),
  newCount: integer("new_count").notNull().default(0),
  changedCount: integer("changed_count").notNull().default(0),
  closedCount: integer("closed_count").notNull().default(0),
  draftsCreated: integer("drafts_created").notNull().default(0),
  autoPublished: integer("auto_published").notNull().default(0),
  queuedEmails: integer("queued_emails").notNull().default(0),
  inboxMatched: integer("inbox_matched").notNull().default(0),
  error: text("error").notNull().default(""),
  detailsJson: text("details_json").notNull().default("{}"),
});

export const automationReviewItems = sqliteTable("automation_review_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  dedupeKey: text("dedupe_key").notNull(),
  kind: text("kind").notNull().default("guide_card"),
  title: text("title").notNull(),
  snippet: text("snippet").notNull().default(""),
  url: text("url").notNull(),
  source: text("source").notNull().default(""),
  category: text("category").notNull().default("visa"),
  country: text("country").notNull().default(""),
  deadlineText: text("deadline_text").notNull().default(""),
  deadlineDate: text("deadline_date"),
  feeText: text("fee_text").notNull().default(""),
  confidence: text("confidence").notNull().default("low"),
  status: text("status").notNull().default("pending"),
  reason: text("reason").notNull().default(""),
  signature: text("signature").notNull().default(""),
  firstSeenAt: integer("first_seen_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  lastSeenAt: integer("last_seen_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  decidedAt: integer("decided_at", { mode: "timestamp_ms" }),
});

// Self-improving loop (30 Dec 2026): privacy-safe aggregate signals
// ONLY — day-level counts by allowlisted key (tab/back/search-gap/
// update-click/marketing-source). No user id, no account, no
// document, no answers, no free-text beyond a normalized
// no-result search term bucket. Learnings are the loop's log:
// what was observed, what safe action was applied (check priority
// only — code is never self-edited live), test result and rollback.
export const automationSignals = sqliteTable("automation_signals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  day: text("day").notNull(),
  signalKey: text("signal_key").notNull(),
  count: integer("count").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const automationLearnings = sqliteTable("automation_learnings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  dedupeKey: text("dedupe_key").notNull(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull().default(""),
  evidenceJson: text("evidence_json").notNull().default("{}"),
  actionTaken: text("action_taken").notNull().default(""),
  status: text("status").notNull().default("observed"),
  testResult: text("test_result").notNull().default(""),
  rollbackNote: text("rollback_note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Durable university-directory snapshot (31 Dec 2026 database
// strengthening): ONE row (id = 1) holding the last verified copy of
// the official Hipo directory, so university search keeps working —
// honestly marked stale — even if the source is unreachable on a cold
// start. Public reference data only; no personal data. The snapshot
// is replaced only by a fresh fetch that passes the record-count
// sanity check, and its checksum is verified before use.
export const universityDirectorySnapshot = sqliteTable("university_directory_snapshot", {
  id: integer("id").primaryKey(),
  sourceUrl: text("source_url").notNull(),
  fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull(),
  recordCount: integer("record_count").notNull(),
  countryCount: integer("country_count").notNull(),
  checksum: text("checksum").notNull(),
  payloadJson: text("payload_json").notNull(),
});
