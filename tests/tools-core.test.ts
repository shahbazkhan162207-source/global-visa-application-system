// Regression tests for the pure tool calculators (run: bun test).
// Added after the 100 demo-user test round (30 Dec 2026), which found
// silent edge cases: negative money, marks over total, CGPA over 4,
// overlapping/invalid Schengen trips, fractional people and a UTC
// date shift. Every tool UI renders from client/src/tools-core.ts, so
// these checks guard the numbers every user sees.
import { describe, expect, test } from "bun:test";
import {
  cgpaResult, costTotal, currencyResult, familyResult, fundsResult,
  ieltsOverall, isoLocalDate, marksResult, namesMatch, nonNeg,
  savingsResult, scamResult, schengenResult, timelineSteps,
} from "../client/src/tools-core";

describe("tools-core edge cases (100 demo-user round)", () => {
  test("negative money never counts", () => {
    expect(nonNeg("-5000")).toBe(0);
    expect(costTotal(["1000", "-500", "abc"])).toBe(1000);
    expect(fundsResult(500, "-100", "100").shortfall).toBe(500);
    expect(savingsResult("-1000", "500", "100", "12").remaining).toBe(0);
    expect(currencyResult("-100", "280", "1")).toBeNull();
  });

  test("marks over total are flagged and capped at 100%", () => {
    const r = marksResult("1100", "1000", "50");
    expect(r.overTotal).toBe(true);
    expect(r.pct).toBe(100);
    expect(marksResult("850", "1000", "50").pct).toBe(85);
  });

  test("CGPA above 4.00 is flagged and not counted", () => {
    const bad = cgpaResult([{ gpa: "4.5", credits: "15" }, { gpa: "3.5", credits: "15" }]);
    expect(bad.invalid).toBe(true);
    expect(bad.cgpa).toBe(3.5);
    expect(cgpaResult([{ gpa: "3.5", credits: "15" }]).invalid).toBe(false);
  });

  test("IELTS overall rounds to nearest half band", () => {
    expect(ieltsOverall([6.5, 6, 6, 6.5]).overall).toBe(6.5);
    expect(ieltsOverall([7, 7, 7, 7]).overall).toBe(7);
  });

  test("Schengen overlapping trips merge, invalid trips are reported", () => {
    const r = schengenResult([
      { entry: "2026-10-01", exit: "2026-10-20" },
      { entry: "2026-10-10", exit: "2026-10-30" },
      { entry: "2026-11-10", exit: "2026-11-01" },
    ], "2026-12-30");
    expect(r?.used).toBe(30);
    expect(r?.invalidTrips).toBe(1);
    expect(r?.left).toBe(60);
  });

  test("family plan counts whole people only", () => {
    const r = familyResult("1", "2.7", "1000");
    expect(r.people).toBe(4);
    expect(r.totalFee).toBe(4000);
  });

  test("local ISO date never shifts a day (Pakistan time)", () => {
    expect(isoLocalDate(new Date(2026, 11, 30, 0, 30))).toBe("2026-12-30");
    const steps = timelineSteps("2027-06-01", [[180, "start"], [0, "goal"]],
      new Date(2026, 11, 30));
    expect(steps[steps.length - 1]?.iso).toBe("2027-06-01");
  });

  test("scam checker levels follow the weights", () => {
    expect(scamResult([3, 3], [false, false]).level).toBe("none");
    expect(scamResult([3, 3], [true, true]).level).toBe("scam");
  });

  test("name matching is exact after case/space cleanup", () => {
    expect(namesMatch("Ahmed  Khan", "ahmed khan")).toBe(true);
    expect(namesMatch("Ahmed Khan", "Ali Khan")).toBe(false);
    expect(namesMatch("", "Ahmed Khan")).toBe(false);
  });
});
