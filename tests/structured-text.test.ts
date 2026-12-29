// Structured professional presentation (29 Dec 2026 owner order:
// no paragraph form anywhere). The splitter must present the exact
// verified wording as short lines and never break domains, URLs,
// decimals, times or abbreviations.
import { describe, expect, test } from "bun:test";
import { needsStructured, splitLabel, splitStructuredLines } from "../client/src/structured-text-core";
import { STUDY } from "../client/src/catalogue";

describe("structured text splitter", () => {
  test("Hungary warning becomes short bullet lines, facts intact", () => {
    const warning = STUDY.find((s) => s.id === "stipendium-hungaricum")?.warning ?? "";
    const lines = splitStructuredLines(warning);
    expect(lines.length).toBeGreaterThanOrEqual(6);
    for (const line of lines) expect(line.length).toBeLessThan(220);
    const joined = lines.join(" ");
    for (const fact of [
      "1 FEBRUARY 2027", "16:00 PKT", "14:00 CET", "scholarship.hec.gov.pk",
      "apply.stipendiumhungaricum.hu", "minimum 50%", "15 January",
    ]) expect(joined).toContain(fact);
  });

  test("domains, decimals, times and abbreviations never split", () => {
    const lines = splitStructuredLines(
      "Apply at scholarship.hec.gov.pk before 16:00 PKT. The fee is US$10.50, e.g. for U.S. routes. Check www.example.gov.uk first.",
    );
    expect(lines).toEqual([
      "Apply at scholarship.hec.gov.pk before 16:00 PKT",
      "The fee is US$10.50, e.g. for U.S. routes",
      "Check www.example.gov.uk first",
    ]);
  });

  test("every catalogue warning/funding/eligibility presents as short lines", () => {
    for (const s of STUDY) {
      for (const text of [s.warning, s.funding, s.eligibility, s.deadlineNote]) {
        if (!text) continue;
        const lines = splitStructuredLines(text);
        expect(lines.length).toBeGreaterThan(0);
        // No line may remain a paragraph: hard ceiling well under
        // the original multi-hundred-character blocks.
        for (const line of lines) expect(line.length).toBeLessThan(420);
      }
    }
  });

  test("short text stays one line; long text needs structure", () => {
    expect(needsStructured("Check the official page.")).toBe(false);
    expect(needsStructured("One fact here. Another fact follows.")).toBe(true);
    expect(splitStructuredLines("")).toEqual([]);
  });

  test("label rows detected, times and URLs are not labels", () => {
    expect(splitLabel("Deadline: 1 February 2027")).toEqual({ label: "Deadline", rest: "1 February 2027" });
    expect(splitLabel("16:00 Pakistan time")).toBeNull();
    expect(splitLabel("https://example.gov.uk/apply")).toBeNull();
  });
});
