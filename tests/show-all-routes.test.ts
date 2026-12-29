// "Show all routes" really shows ALL routes (owner report 29 Dec 2026:
// "jab be hum kisi cheez ma check krta han show all routes to aga
// frence ka link kue show hota ha sra routes kue nhi show hota").
// Root cause: browse lists were scoped to the saved destination
// (France) and the show-all buttons never cleared that scope, the
// selected-field lock, or the eligibility hiding — so after tapping
// show-all only France routes remained. These tests pin the rules:
// destination scopes only until show-all/search, show-all shows every
// country, and not-eligible routes are shown labelled, never hidden,
// only after an explicit show-all.
import { describe, expect, test } from "bun:test";
import { browseScopeDestination, studyCountryInScope } from "../client/src/global-flow";
import { eligibilityHidesRoute } from "../client/src/eligibility";
import { STUDY, JOB_CHANNELS } from "../client/src/catalogue";
import { GUIDES } from "../client/src/visa-data";

describe("browse destination scope", () => {
  test("France selected, no search, no show-all: scoped to France only", () => {
    expect(browseScopeDestination("France", "", false)).toBe("France");
  });
  test("show-all turns the France scope off — every country", () => {
    expect(browseScopeDestination("France", "", true)).toBe("");
  });
  test("typing a search also turns the scope off", () => {
    expect(browseScopeDestination("France", "Germany", false)).toBe("");
  });
  test("any/empty destination never scopes", () => {
    expect(browseScopeDestination("any", "", false)).toBe("");
    expect(browseScopeDestination("", "", false)).toBe("");
  });
});

describe("show-all really shows every country's routes", () => {
  test("France scope: only France (+ multi-European) study routes pass", () => {
    const scope = browseScopeDestination("France", "", false);
    const shown = STUDY.filter((s) => studyCountryInScope(s.country, scope));
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThan(STUDY.length);
    expect(shown.every((s) => s.country === "France" || s.country.includes("Multiple"))).toBe(true);
  });
  test("show-all: all study routes pass, many countries", () => {
    const scope = browseScopeDestination("France", "", true);
    const shown = STUDY.filter((s) => studyCountryInScope(s.country, scope));
    expect(shown.length).toBe(STUDY.length);
    expect(new Set(shown.map((s) => s.country)).size).toBeGreaterThan(10);
  });
  test("show-all: job channels and visit guides are not France-only", () => {
    const scope = browseScopeDestination("France", "", true);
    const jobs = JOB_CHANNELS.filter((j) => !scope || j.countries.includes(scope));
    const guides = GUIDES.filter((g) => !scope || g.destination === scope);
    expect(jobs.length).toBe(JOB_CHANNELS.length);
    expect(guides.length).toBe(GUIDES.length);
    expect(new Set(guides.map((g) => g.destination)).size).toBeGreaterThan(10);
  });
});

describe("eligibility hiding vs show-all", () => {
  test("personalised list hides not-eligible open routes", () => {
    expect(eligibilityHidesRoute(true, "no", false)).toBe(true);
  });
  test("explicit show-all shows them (labelled not eligible)", () => {
    expect(eligibilityHidesRoute(true, "no", true)).toBe(false);
  });
  test("eligible / check-official routes are never hidden", () => {
    expect(eligibilityHidesRoute(true, "yes", false)).toBe(false);
    expect(eligibilityHidesRoute(true, "check", false)).toBe(false);
  });
  test("closed/not-open warnings stay visible either way", () => {
    expect(eligibilityHidesRoute(true, "no", false, true)).toBe(false);
  });
  test("no saved answers: nothing hidden", () => {
    expect(eligibilityHidesRoute(false, "no", false)).toBe(false);
  });
});
