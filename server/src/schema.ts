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

// CNIC login account. CNIC and mobile are NEVER stored in plain text:
// only a one-way hash (for lookup/matching) plus a masked display string.
// CNIC is a login username only — no NADRA verification is performed.
// Multi-account: one row per person, looked up by cnic_hash (unique
// index in migration). Sessions carry account_id; a session without
// an account (legacy) unlocks nothing.
export const userAccount = sqliteTable("user_account", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  cnicHash: text("cnic_hash").notNull(),
  cnicMasked: text("cnic_masked").notNull(),
  mobileHash: text("mobile_hash").notNull(),
  mobileMasked: text("mobile_masked").notNull(),
  passwordSalt: text("password_salt").notNull(),
  passwordHash: text("password_hash").notNull(),
  recoveryKeyHash: text("recovery_key_hash").notNull(),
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
