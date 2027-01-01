// Jobs updates + alag alag update areas (31 Dec 2026 owner asks):
// daily legal/official jobs with salary/sponsorship honesty, scam
// jobs dropped, and every update in exactly one area — Study, Jobs,
// Visit, Business, Family/Spouse, Medical, Transit, Hajj/Umrah,
// Visa Rules & Fees, Universities. Mixing must be impossible.
import { describe, expect, test } from "bun:test";
import {
  extractSalary, isScamJobText, sponsorshipLabel,
} from "../server/src/automation-core";
import { UPDATE_AREAS, updateAreaOf } from "../client/src/update-areas-core";

describe("Job salary — explicit official wording only", () => {
  test("salary stated in official text is shown", () => {
    expect(extractSalary("Staff Nurse vacancy", "Salary: £28,407 per year. Apply online."))
      .toContain("£28,407");
    expect(extractSalary("Driver jobs", "Monthly salary SAR 2,500 plus accommodation."))
      .toContain("SAR 2,500");
  });
  test("no salary wording = check official, never invented", () => {
    expect(extractSalary("Welder vacancy", "Apply before the closing date."))
      .toMatch(/Check official listing/);
    // A fee/threshold amount is not a salary.
    expect(extractSalary("Work permit", "Application fee DKK 6,395. Salary threshold applies."))
      .toMatch(/Check official listing/);
  });
});

describe("Visa sponsorship label — never promised", () => {
  test("sponsorship mentioned still says confirm", () => {
    expect(sponsorshipLabel("Nurse", "Certificate of sponsorship available for eligible candidates."))
      .toMatch(/mentioned — confirm/);
    expect(sponsorshipLabel("Care worker", "We are a licensed sponsor licence holder."))
      .toMatch(/mentioned — confirm/);
  });
  test("explicit no-sponsorship wins", () => {
    expect(sponsorshipLabel("Nurse", "Sponsorship is not available for this role."))
      .toMatch(/No visa sponsorship stated/);
    expect(sponsorshipLabel("Nurse", "We cannot sponsor visas for this post."))
      .toMatch(/No visa sponsorship stated/);
  });
  test("silence stays check-official", () => {
    expect(sponsorshipLabel("Electrician vacancy", "Apply with your CV."))
      .toMatch(/Check official listing/);
  });
});

describe("Scam jobs are dropped", () => {
  test("fee-to-agent patterns detected", () => {
    expect(isScamJobText("Guaranteed visa job", "Pay the agent on WhatsApp to confirm your seat.")).toBe(true);
    expect(isScamJobText("Driver needed", "Send processing fee to personal account.")).toBe(true);
    expect(isScamJobText("Jobs abroad", "Contact on WhatsApp and pay charges first.")).toBe(true);
  });
  test("honest official listings pass", () => {
    expect(isScamJobText("Staff Nurse vacancy", "Apply online. No fee is charged at any stage.")).toBe(false);
    expect(isScamJobText("BEOE foreign jobs", "Verify the OEP licence before paying any licensed recruiter.")).toBe(false);
  });
});

describe("Update areas — alag alag, no mixing", () => {
  test("stored category decides Study/Jobs/Hajj/Universities", () => {
    expect(updateAreaOf({ category: "scholarship", title: "Job fair scholarship" })).toBe("study");
    expect(updateAreaOf({ category: "job", title: "Study leave policy for workers" })).toBe("jobs");
    expect(updateAreaOf({ category: "hajj-umrah", title: "Umrah visa update" })).toBe("hajj-umrah");
    expect(updateAreaOf({ category: "university", title: "Recognised universities list" })).toBe("universities");
  });
  test("visa bucket splits by official wording", () => {
    expect(updateAreaOf({ category: "visa", title: "Visitor visa fee change" })).toBe("visit");
    expect(updateAreaOf({ category: "visa", title: "Business visitor rules updated" })).toBe("business");
    expect(updateAreaOf({ category: "visa", title: "Spouse visa minimum income" })).toBe("family");
    expect(updateAreaOf({ category: "visa", title: "Family reunification permit" })).toBe("family");
    expect(updateAreaOf({ category: "visa", title: "Medical treatment visa guidance" })).toBe("medical");
    expect(updateAreaOf({ category: "visa", title: "Airport transit visa list" })).toBe("transit");
    expect(updateAreaOf({ category: "visa", title: "Visa application fees increase from April" })).toBe("visa-rules");
  });
  test("every area is selectable and unique", () => {
    const ids = UPDATE_AREAS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("all");
    for (const id of ["study", "jobs", "visit", "business", "family", "medical", "transit", "hajj-umrah", "visa-rules"]) {
      expect(ids).toContain(id as never);
    }
  });
});
