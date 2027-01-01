// Automation safety tests (30 Dec 2026 full-software automation):
// structured extraction must never invent a deadline/fee, and
// uncertain eligibility/fee items must never auto-publish.
import { describe, expect, test } from "bun:test";
import {
  classifyOfficialItem, countryFromTitle, extractDeadline, extractFee,
} from "../server/src/automation-core";

describe("automation structured extraction", () => {
  test("explicit deadline extracted with date", () => {
    const d = extractDeadline(
      "GEM deadline 15 January 2027 (Multiple countries (Erasmus+))",
      "Applications close 15 January 2027, 23:59 CET.",
    );
    expect(d.date).toBe("2027-01-15");
  });

  test("verified openUntil wins and is labelled", () => {
    const d = extractDeadline("KAUST Round 3", "No date in snippet.", "2027-03-21");
    expect(d.date).toBe("2027-03-21");
    expect(d.text).toContain("2027-03-21");
  });

  test("no explicit deadline means check official, never invented", () => {
    const d = extractDeadline("Visa rules", "Fees changed in January 2027.");
    expect(d.date).toBeNull();
    expect(d.text).toContain("Check official");
  });

  test("explicit no-fee and fee amounts only", () => {
    expect(extractFee("GEM", "There is no application fee.")).toContain("FREE");
    expect(extractFee("Visit visa", "The application fee is £115 for six months."))
      .toContain("£115");
    // Salary threshold is never labelled an applying fee.
    expect(extractFee("Work route", "Salary threshold fee discussion: DKK 571,000 per year."))
      .toContain("Check official");
    expect(extractFee("Scholarship", "Monthly allowance €1,400."))
      .toContain("Check official");
  });

  test("country from trailing title parentheses", () => {
    expect(countryFromTitle("CSC via HEC (China)")).toBe("China");
    expect(countryFromTitle("GEM (Multiple countries (Erasmus+))"))
      .toBe("Multiple countries (Erasmus+)");
    expect(countryFromTitle("UK visa rules")).toBe("");
  });
});

describe("automation auto-publish safety", () => {
  test("verified watchlist structured item auto-publishes", () => {
    const c = classifyOfficialItem({
      title: "GEM deadline (Multiple countries (Erasmus+))",
      snippet: "Deadline 15 January 2027. No application fee.",
      watchlist: true, verifiedAt: "2026-12-30", openUntil: "2027-01-15",
      status: "current", deadlineDate: "2027-01-15", closureText: "",
    });
    expect(c.confidence).toBe("high");
    expect(c.autoPublish).toBe(true);
  });

  test("uncertain eligibility/fee search item never auto-publishes", () => {
    const c = classifyOfficialItem({
      title: "New eligibility rules and fee increase",
      snippet: "Eligibility changed; fee is now £200. Deadline 1 March 2027.",
      watchlist: false, status: "changed", deadlineDate: "2027-03-01",
      closureText: "",
    });
    expect(c.autoPublish).toBe(false);
    expect(c.confidence).toBe("low");
  });

  test("fetch-failed item never auto-publishes", () => {
    const c = classifyOfficialItem({
      title: "CSC via HEC (China)", snippet: "OPEN verified note.",
      watchlist: true, verifiedAt: "2026-12-30", openUntil: "2027-01-05",
      status: "current", deadlineDate: "2027-01-05", closureText: "",
      fetchFailed: true,
    });
    expect(c.autoPublish).toBe(false);
  });

  test("unverified explicit deadline still needs review", () => {
    const c = classifyOfficialItem({
      title: "Programme applications open",
      snippet: "Deadline 20 February 2027.",
      watchlist: false, status: "new", deadlineDate: "2027-02-20",
      closureText: "",
    });
    expect(c.autoPublish).toBe(false);
    expect(c.confidence).toBe("medium");
  });
});

import {
  deriveLearnings, normalizeSignalKey, sourcePriority,
} from "../server/src/automation-core";

describe("self-improving loop privacy + learning rules", () => {
  test("only allowlisted aggregate signal keys are stored", () => {
    expect(normalizeSignalKey("tab:study")).toBe("tab:study");
    expect(normalizeSignalKey("back:guide")).toBe("back:guide");
    expect(normalizeSignalKey("search_gap:nursing germany")).toBe("search_gap:nursing germany");
    expect(normalizeSignalKey("marketing:facebook")).toBe("marketing:facebook");
    // Identity-shaped or free-text signals are rejected, never stored.
    expect(normalizeSignalKey("tab:user@example.com")).toBeNull();
    expect(normalizeSignalKey("search_gap:passport 123456")).toBeNull();
    expect(normalizeSignalKey("name:shahbaz")).toBeNull();
    expect(normalizeSignalKey("search_gap:this is a very long personal sentence here")).toBeNull();
  });

  test("learned check priority from failures/changes", () => {
    expect(sourcePriority(0, 0)).toBe(0);
    expect(sourcePriority(2, 0)).toBe(1);
    expect(sourcePriority(0, 3)).toBe(2);
    expect(sourcePriority(5, 0)).toBe(2);
  });

  test("safe learning applies, content learning needs review", () => {
    const learnings = deriveLearnings({
      failingSources: [{ title: "HEC", url: "https://hec.gov.pk/x", consecutiveFailures: 4, changeCount: 1 }],
      changingSources: [],
      pendingReviewKinds: { broken_link: 3 },
      signals: { "search_gap:nursing": 9, "back:guide": 20, "marketing:facebook": 12, "update_click:scholarship": 8 },
    });
    const applied = learnings.filter((l) => l.status === "applied");
    const review = learnings.filter((l) => l.status === "needs_review");
    expect(applied.length).toBe(1);
    expect(applied[0]?.rollbackNote).toContain("rollback");
    expect(review.length).toBeGreaterThanOrEqual(3);
    // No learning ever claims a code/content change was self-applied.
    for (const l of review) expect(l.actionTaken).toContain("None automatic");
  });
});
