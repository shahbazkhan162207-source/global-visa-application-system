// No-mixing regression (owner order 29 Dec 2026: "koi be kisi be
// country ka data dosri country ma mix na ho or baki be kai mixing
// na ho" — no country data mixing, and no other mixing either).
//
// Country scope of the rendered Guide text itself lives in
// guide-country-scope.test.ts (all categories x all destinations).
// This file covers the rest:
//  - multi-country study routes (Erasmus etc.) only under a
//    destination inside their stated scope,
//  - category mixing (each door asks its own questions and returns
//    its own kind of route),
//  - language mixing (English/Roman slots never carry Urdu/Arabic
//    script; Urdu/Arabic slots are really Urdu/Arabic script),
//  - text mixing (no undefined/NaN/[object placeholders rendered).
import { describe, expect, test } from "bun:test";
import { scopedProcessSteps } from "../client/src/process-steps";
import {
  CATEGORY_CHECKLISTS, CATEGORY_QUESTIONS, categoryResults,
  type CategoryDoor,
} from "../client/src/visa-categories";
import {
  hajjResults, studyResults, visitResults, workResults,
} from "../client/src/easy-start";
import {
  studyCountryInScope, type GlobalContext,
} from "../client/src/global-flow";
import { pick, type Quad } from "../client/src/i18n";

const t = (q: Quad) => q[0];
const ctx = (dest: string, origin = "Pakistan"): GlobalContext => ({
  region: "", residence: origin, nationality: origin,
  destinationRegion: "", destination: dest,
});
const DOORS = ["study", "work", "visit", "hajj", "business", "family", "medical", "transit"];
const DESTS = ["China", "Germany", "United Kingdom", "United States",
  "Canada", "Saudi Arabia", "Australia", "Japan", "Pakistan", "India",
  "United Arab Emirates", "Turkey (Türkiye)"];

describe("Country mixing — multi-country study routes stay in scope", () => {
  test("studyCountryInScope: Erasmus only under Europe, never China/Canada/US", () => {
    const erasmus = "Multiple European countries";
    for (const dest of ["Germany", "France", "United Kingdom", "Netherlands"]) {
      expect(studyCountryInScope(erasmus, dest)).toBe(true);
    }
    for (const dest of ["China", "Canada", "United States", "Saudi Arabia",
      "Australia", "Japan", "Pakistan", "India", "United Arab Emirates"]) {
      expect(studyCountryInScope(erasmus, dest)).toBe(false);
    }
    expect(studyCountryInScope("China", "China")).toBe(true);
    expect(studyCountryInScope("China", "Germany")).toBe(false);
    expect(studyCountryInScope(erasmus, "any")).toBe(true);
    expect(studyCountryInScope(erasmus, "")).toBe(true);
  });

  test("study Guide cards: every card's country is the destination or in-scope multi-country", () => {
    for (const dest of DESTS) {
      const cards = studyResults(
        { field: "all", level: "all", funding: "all" }, t, "en", ctx(dest));
      for (const card of cards) {
        expect(studyCountryInScope(card.country ?? "", dest)).toBe(true);
      }
      if (dest === "China" || dest === "Canada") {
        expect(cards.some((c) => (c.country ?? "").includes("Multiple"))).toBe(false);
      }
    }
    // Germany keeps its labelled multi-country routes.
    const germany = studyResults(
      { field: "all", level: "all", funding: "all" }, t, "en", ctx("Germany"));
    expect(germany.some((c) => c.country === "Multiple European countries")).toBe(true);
  });

  test("work/visit/hajj cards carry only their own destination", () => {
    for (const dest of DESTS) {
      for (const card of workResults({}, t, ctx(dest), "en")) {
        expect((card.country ?? "").split(",").map((c) => c.trim())).toContain(dest);
      }
      for (const card of visitResults({}, t, ctx(dest))) {
        expect(card.country).toBe(dest);
      }
    }
    for (const journey of ["hajj", "umrah"]) {
      for (const card of hajjResults({ journey }, t, ctx("Saudi Arabia"))) {
        expect(card.country ?? "").toContain("Saudi Arabia");
      }
    }
  });
});

describe("Category mixing — each door is its own", () => {
  test("category question ids are disjoint across doors", () => {
    const seen = new Map<string, string>();
    for (const door of ["business", "family", "medical", "transit"] as CategoryDoor[]) {
      for (const q of CATEGORY_QUESTIONS[door]) {
        expect(seen.has(q.id)).toBe(false);
        seen.set(q.id, door);
      }
    }
  });

  test("category results speak about their own category only", () => {
    const answers: Record<CategoryDoor, Record<string, string>> = {
      business: { purpose: "meeting", invitation: "yes", duration: "few-days" },
      family: { relation: "spouse", goal: "live", sponsor: "citizen-pr" },
      medical: { who: "both", hospital: "ready", payer: "self" },
      transit: { type: "airside", layover: "under-24", onward: "both" },
    };
    const keywords: Record<CategoryDoor, RegExp> = {
      business: /business|meeting|conference|trade/i,
      family: /family|spouse|partner|parent/i,
      medical: /medical|treatment|hospital|patient/i,
      transit: /transit|airport|layover|onward/i,
    };
    for (const dest of ["Germany", "China", "Canada", "United Arab Emirates"]) {
      for (const door of Object.keys(answers) as CategoryDoor[]) {
        const results = categoryResults(door, answers[door], t, ctx(dest));
        expect(results.length).toBeGreaterThan(0);
        for (const r of results) {
          const text = [r.title, r.canApply, ...r.process].join(" ");
          expect(keywords[door].test(text)).toBe(true);
          expect(r.title).toContain(dest.split(" (")[0]!);
        }
      }
    }
  });
});

describe("Language mixing — each language slot is that language", () => {
  const ARABIC_SCRIPT = /[\u0600-\u06FF]/;

  test("pick() maps each language to its own slot", () => {
    const q: Quad = ["English", "Roman", "اردو", "العربية"];
    expect(pick("en", q)).toBe("English");
    expect(pick("ur-roman", q)).toBe("Roman");
    expect(pick("ur", q)).toBe("اردو");
    expect(pick("ar", q)).toBe("العربية");
  });

  test("Guide process steps: EN/Roman have no Urdu-Arabic script, UR/AR are script", () => {
    const failures: string[] = [];
    let checked = 0;
    for (const door of DOORS) {
      for (const dest of DESTS) {
        for (const step of scopedProcessSteps(door, dest, "Pakistan,Pakistan")) {
          const quads = [step.text, step.fee, step.time]
            .filter((q): q is Quad => Array.isArray(q));
          for (const q of quads) {
            checked++;
            if (ARABIC_SCRIPT.test(q[0])) failures.push(`EN ${door}/${dest}: ${q[0].slice(0, 60)}`);
            if (ARABIC_SCRIPT.test(q[1])) failures.push(`ROMAN ${door}/${dest}: ${q[1].slice(0, 60)}`);
            if (q[2].length > 25 && !ARABIC_SCRIPT.test(q[2])) failures.push(`UR ${door}/${dest}: ${q[2].slice(0, 60)}`);
            if (q[3].length > 25 && !ARABIC_SCRIPT.test(q[3])) failures.push(`AR ${door}/${dest}: ${q[3].slice(0, 60)}`);
          }
        }
      }
    }
    console.log(`LANGUAGE slots checked: ${checked}, mixing failures: ${failures.length}`);
    expect(failures).toEqual([]);
  });

  test("category questions and checklists keep language slots clean", () => {
    const failures: string[] = [];
    const check = (q: Quad, where: string) => {
      if (ARABIC_SCRIPT.test(q[0])) failures.push(`EN ${where}: ${q[0].slice(0, 60)}`);
      if (ARABIC_SCRIPT.test(q[1])) failures.push(`ROMAN ${where}: ${q[1].slice(0, 60)}`);
      if (q[2].length > 25 && !ARABIC_SCRIPT.test(q[2])) failures.push(`UR ${where}: ${q[2].slice(0, 60)}`);
      if (q[3].length > 25 && !ARABIC_SCRIPT.test(q[3])) failures.push(`AR ${where}: ${q[3].slice(0, 60)}`);
    };
    for (const door of ["business", "family", "medical", "transit"] as CategoryDoor[]) {
      for (const q of CATEGORY_QUESTIONS[door]) {
        check(q.q, `${door}/${q.id}`);
        check(q.help, `${door}/${q.id}/help`);
        for (const o of q.options) check(o.label, `${door}/${q.id}/${o.id}`);
      }
      for (const item of CATEGORY_CHECKLISTS[door]) check(item, `${door}/checklist`);
    }
    expect(failures).toEqual([]);
  });
});

describe("Text mixing — no placeholder junk in rendered Guide text", () => {
  test("no undefined/NaN/[object/null placeholders in any door x destination steps", () => {
    const failures: string[] = [];
    for (const door of DOORS) {
      for (const dest of DESTS) {
        const text = scopedProcessSteps(door, dest, "Pakistan,Pakistan")
          .flatMap((s) => [...s.text, ...(s.fee ?? []), ...(s.time ?? [])])
          .join("\n");
        for (const junk of ["undefined", "NaN", "[object", "null", "${"]) {
          if (text.includes(junk)) failures.push(`${door}/${dest}: contains "${junk}"`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
