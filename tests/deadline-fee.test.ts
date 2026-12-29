// Deadline + applying-fee rule (owner orders 29 Dec 2026:
// "jo be university ya link batata ho us ke sth deadline be must
// honi chaya" + "or applying fees be must show ho" + "sra
// combinations be check kro kisi trn be galat information nhi show
// honi chaya 0% be nhi").
//
// Every university/link surface derives its two facts from
// client/src/deadline-fee.ts, so this file checks the combinations
// at that source: every study listing, job channel, visit guide and
// fee route at a fixed date, exact/FREE fees only where verified,
// unknown = check official, closed/upcoming/not-open never reads as
// apply-now, and the seven Erasmus Mundus programmes added
// 29 Dec 2026 with programme-only dates.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { FEE_ROUTES, JOB_CHANNELS, STUDY } from "../client/src/catalogue";
import { GUIDES } from "../client/src/visa-data";
import {
  factsForOfficialUrl, feeRouteDeadlineFee, guideDeadlineFee,
  jobDeadlineFee, studyApplicationFeeText, studyDeadlineFee,
  studyDeadlineText, supervisorDeadlineFee,
} from "../client/src/deadline-fee-core";

const NOW = new Date("2026-12-29T12:00:00+05:00");
const byId = (id: string) => {
  const s = STUDY.find((x) => x.id === id);
  if (!s) throw new Error(`missing study listing ${id}`);
  return s;
};
const clean = (text: string) => {
  expect(text.trim().length).toBeGreaterThan(10);
  expect(text).not.toContain("undefined");
  expect(text).not.toContain("NaN");
  expect(text).not.toContain("[object");
  expect(text).not.toContain("null");
};

describe("Every route carries deadline + applying fee", () => {
  test(`all ${STUDY.length} study listings produce both facts`, () => {
    let combos = 0;
    for (const s of STUDY) {
      const facts = studyDeadlineFee(s, NOW);
      clean(facts.deadline);
      clean(facts.applicationFee);
      combos += 1;
    }
    console.log(`study deadline+fee combos checked: ${combos}`);
    expect(combos).toBe(STUDY.length);
  });

  test(`all ${JOB_CHANNELS.length} job channels produce both facts`, () => {
    for (const j of JOB_CHANNELS) {
      const facts = jobDeadlineFee(j);
      clean(facts.deadline);
      clean(facts.applicationFee);
    }
    console.log(`job deadline+fee combos checked: ${JOB_CHANNELS.length}`);
  });

  test(`all ${GUIDES.length} visit guides produce timing + fee`, () => {
    for (const g of GUIDES) {
      const facts = guideDeadlineFee(g);
      clean(facts.deadline);
      clean(facts.applicationFee);
      expect(facts.applicationFee).toContain(g.feeNote.slice(0, 24));
    }
    console.log(`visit guide deadline+fee combos checked: ${GUIDES.length}`);
  });

  test(`all ${FEE_ROUTES.length} fee routes produce both facts`, () => {
    for (const r of FEE_ROUTES) {
      const facts = feeRouteDeadlineFee(r);
      clean(facts.deadline);
      clean(facts.applicationFee);
    }
    console.log(`fee-route deadline+fee combos checked: ${FEE_ROUTES.length}`);
  });

  test("status x budget matrix: no combination invents a fee", () => {
    const cells = new Set<string>();
    for (const s of STUDY) {
      cells.add(`${s.status}|${s.budget}|${s.deadline ? "dated" : "undated"}`);
      const fee = studyApplicationFeeText(s, NOW);
      if (s.budget !== "Free to apply") {
        // Exact amounts may appear only from the verified exact-fee
        // map; a Low/Medium/Check budget alone never becomes a figure
        // without the check-official qualification.
        const hasFigure = /(QR|QAR|AED|USD|JPY|€|£|Rs)\s?[\d,]+/.test(fee);
        if (hasFigure) {
          expect(fee.toLowerCase()).toMatch(/official|non-refundable|example|was|check|waiver|vat/);
        } else {
          expect(fee.toLowerCase()).toMatch(/check|confirm|official/);
        }
      }
    }
    console.log(`study status/budget/date cells checked: ${cells.size} (${[...cells].sort().join("; ")})`);
    expect(cells.size).toBeGreaterThan(5);
  });
});

describe("Exact and FREE fees only where verified", () => {
  test("exact verified application fees", () => {
    expect(studyApplicationFeeText(byId("qatar-uni-graduate"), NOW)).toContain("QR 350");
    expect(studyApplicationFeeText(byId("hbku"), NOW)).toContain("QAR 250");
    expect(studyApplicationFeeText(byId("aus-sharjah-private"), NOW)).toContain("AED 400");
    expect(studyApplicationFeeText(byId("aus-sharjah-private"), NOW)).toContain("5% VAT");
    const aub = studyApplicationFeeText(byId("aub-beirut-private"), NOW);
    expect(aub).toContain("USD 50");
    expect(aub.toLowerCase()).toContain("closed");
    expect(studyApplicationFeeText(byId("adb-jsp"), NOW)).toContain("JPY 5,500");
    expect(studyApplicationFeeText(byId("adb-jsp"), NOW).toLowerCase()).toContain("example");
  });

  test("FREE only with its real scope", () => {
    expect(studyApplicationFeeText(byId("csc-china-hec"), NOW)).toStartWith("FREE");
    expect(studyApplicationFeeText(byId("csc-china-hec"), NOW).toLowerCase()).toContain("test");
    expect(studyApplicationFeeText(byId("gem-erasmus"), NOW)).toStartWith("FREE");
    expect(studyApplicationFeeText(byId("gem-erasmus"), NOW).toLowerCase()).toContain("no application fee");
    // Generic Erasmus/DAAD must never claim a universal free fee.
    for (const id of ["erasmus-mundus", "daad-epos", "daad-database"]) {
      const fee = studyApplicationFeeText(byId(id), NOW);
      expect(fee.startsWith("FREE")).toBe(false);
      expect(fee.toLowerCase()).toContain("check");
    }
  });

  test("tuition/salary/stipend never relabelled as applying fee", () => {
    for (const s of STUDY) {
      const fee = studyApplicationFeeText(s, NOW).toLowerCase();
      expect(fee).not.toContain("stipend of");
      expect(fee).not.toContain("salary");
    }
    for (const j of JOB_CHANNELS) {
      const fee = jobDeadlineFee(j).applicationFee.toLowerCase();
      if (fee.includes("salary")) expect(fee).toContain("not a fee");
    }
  });
});

describe("Closed / upcoming / not-open honesty", () => {
  test("named regressions keep their warnings in the deadline line", () => {
    const kaust = studyDeadlineText(byId("kaust"), NOW);
    expect(kaust).toContain("3 Jan 2027");
    expect(kaust).toContain("21 Mar 2027");
    expect(studyDeadlineText(byId("eiffel-france"), NOW).toLowerCase()).toContain("institution");
    const turkiye = studyDeadlineText(byId("turkiye-burslari"), NOW).toLowerCase();
    expect(turkiye).toContain("isdb");
    expect(turkiye).toMatch(/not announced|phd/);
    expect(studyDeadlineText(byId("russia-quota"), NOW).toLowerCase()).toContain("closed");
    expect(studyDeadlineText(byId("slovakia-nsp"), NOW).toLowerCase()).toContain("closed");
    expect(studyDeadlineText(byId("jj-wbgsp-2027"), NOW).toLowerCase()).toContain("admission");
    expect(studyDeadlineText(byId("adb-jsp"), NOW).toLowerCase()).toContain("institution");
    expect(studyDeadlineText(byId("aus-sharjah-private"), NOW).toLowerCase()).toContain("admission");
    expect(studyDeadlineText(byId("si-sweden-not-open"), NOW).toLowerCase()).toMatch(/not open|pakistan/);
    expect(byId("erasmus-mundus").deadline).toBeNull();
    expect(studyDeadlineText(byId("erasmus-mundus"), NOW).toLowerCase()).toMatch(/no single|programme/);
  });

  test("no closed/expired listing reads as days-left apply-now", () => {
    for (const s of STUDY) {
      const text = studyDeadlineText(s, NOW).toLowerCase();
      const expired = s.deadline !== null && new Date(`${s.deadline}T23:59:59`).getTime() < NOW.getTime();
      if (s.status === "closed" || s.status === "discontinued" || expired) {
        expect(text).toMatch(/closed|discontinued|passed|not open|next/);
        expect(text).not.toMatch(/\d+ days? left/);
      }
    }
  });
});

describe("Seven Erasmus Mundus programmes (checked 29 Dec 2026)", () => {
  const expected: Record<string, { deadline: string; time: string }> = {
    "glocal-erasmus": { deadline: "2027-01-14", time: "13:00" },
    "euroculture-erasmus": { deadline: "2027-01-15", time: "day early" },
    "gem-erasmus": { deadline: "2027-01-15", time: "23:59" },
    "clmce-erasmus": { deadline: "2027-01-22", time: "13:00" },
    "fipdes-erasmus": { deadline: "2027-01-25", time: "14:00" },
    "epog-jm-erasmus": { deadline: "2027-01-27", time: "13:00" },
    "glodep-erasmus": { deadline: "2027-01-31", time: "day early" },
  };
  test("all seven exist, open, programme-only, correct dates", () => {
    for (const [id, want] of Object.entries(expected)) {
      const s = byId(id);
      expect(s.status).toBe("open");
      expect(s.deadline).toBe(want.deadline);
      expect(s.country).toBe("Multiple European countries");
      expect(s.lastChecked).toBe("29 Dec 2026");
      const facts = studyDeadlineFee(s, NOW);
      expect(facts.deadline).toContain(want.time);
      expect(`${s.warning ?? ""} ${s.deadlineNote}`.toLowerCase()).toContain("programme");
      if (id === "gem-erasmus") {
        expect(facts.applicationFee).toStartWith("FREE");
      } else {
        expect(facts.applicationFee.toLowerCase()).toContain("not confirmed");
        expect(facts.applicationFee.toLowerCase()).toContain("check");
      }
    }
    console.log(`erasmus programme combos checked: ${Object.keys(expected).length}`);
  });

  test("no invented closing time for Euroculture/GLODEP; FIPDes says before", () => {
    for (const id of ["euroculture-erasmus", "glodep-erasmus"]) {
      const s = byId(id);
      expect(`${s.deadlineNote} ${s.closingSoonNote ?? ""}`).not.toMatch(/\d{1,2}:\d{2}/);
    }
    expect(byId("fipdes-erasmus").deadlineNote.toLowerCase()).toContain("before");
    expect(`${byId("epog-jm-erasmus").deadlineNote} ${byId("epog-jm-erasmus").warning ?? ""}`.toLowerCase()).toContain("1-year");
    expect(byId("glodep-erasmus").deadlineNote.toLowerCase()).toContain("self-paid");
  });

  test("Closing Soon 30-day window at 29 Dec 2026 drops nothing silently", () => {
    const day = 24 * 3600 * 1000;
    const soon = STUDY
      .filter((s) => s.status === "open" && (!s.deadlineChipLabel || s.nextRoundDeadline || (s.closingSoonInclude && s.closingSoonWarning)))
      .map((s) => {
        const round = s.nextRoundDeadline;
        const roundDays = round ? Math.round((new Date(`${round}T00:00:00`).getTime() - new Date("2026-12-29T00:00:00").getTime()) / day) : null;
        const usingRound = roundDays !== null && roundDays >= 0;
        const date = usingRound ? round : s.deadline;
        const days = date ? Math.round((new Date(`${date}T00:00:00`).getTime() - new Date("2026-12-29T00:00:00").getTime()) / day) : null;
        return { s, date, days };
      })
      .filter((x) => x.date !== null && x.days !== null && x.days >= 0 && x.days <= 30)
      .sort((a, b) => (a.days ?? 99) - (b.days ?? 99));
    const ids = soon.map((x) => x.s.id);
    console.log(`closing-soon 30-day combos at 2026-12-29: ${ids.length} (${ids.join(", ")})`);
    for (const id of ["glocal-erasmus", "euroculture-erasmus", "gem-erasmus", "clmce-erasmus", "fipdes-erasmus", "epog-jm-erasmus"]) {
      expect(ids).toContain(id);
    }
    // GLODEP (31 Jan) is 33 days away on 29 Dec: in Study/Updates now,
    // enters the 30-day strip later — excluded by window, not by a cap.
    expect(ids).not.toContain("glodep-erasmus");
    const app = readFileSync("client/src/App.tsx", "utf8");
    const strip = app.slice(app.indexOf("function ClosingSoonStrip"), app.indexOf("function ClosingSoonStrip") + 6000);
    expect(strip).not.toContain(".slice(0, 10)");
  });

  test("Updates watchlists carry all seven rows (server + device copy)", () => {
    const server = readFileSync("server/src/actions.ts", "utf8");
    const local = readFileSync("client/src/local-api.ts", "utf8");
    for (const name of ["GLOCAL", "Euroculture", "GEM", "CLMCE", "FIPDes", "EPOG-JM", "GLODEP"]) {
      expect(server).toContain(name);
      expect(local).toContain(name);
    }
  });
});

describe("Link facts never leak across countries", () => {
  test("factsForOfficialUrl inherits only the exact route", () => {
    const qatar = byId("qatar-uni-graduate");
    expect(factsForOfficialUrl(qatar.url).applicationFee).toContain("QR 350");
    const unknown = factsForOfficialUrl("https://example-university.invalid/apply");
    expect(unknown.applicationFee.toLowerCase()).toMatch(/check|confirm|official/);
    expect(unknown.applicationFee).not.toContain("QR 350");
    expect(factsForOfficialUrl("https://hajj.mora.gov.pk/login").deadline.toLowerCase()).toContain("hajj");
    expect(factsForOfficialUrl("https://www.nusuk.sa/en/umrah-visa/").applicationFee).toContain("101");
  });

  test("supervisor facts are the university admission route, labelled", () => {
    expect(supervisorDeadlineFee("KAUST").deadline).toContain("3 Jan 2027");
    expect(supervisorDeadlineFee("Hamad Bin Khalifa University (HBKU)").applicationFee).toContain("QAR 250");
    const other = supervisorDeadlineFee("Some Other University");
    expect(other.applicationFee.toLowerCase()).toContain("check");
  });

  test("every external-link surface file uses deadline/fee facts", () => {
    const files = [
      "App.tsx", "account-home.tsx", "compare.tsx", "doors.tsx",
      "easy-start.tsx", "global-flow.tsx", "hajj-hotels.tsx", "hajj.tsx",
      "more-features.tsx", "process-steps.tsx", "scan-opportunities.tsx",
      "tools.tsx", "universities-guide.tsx", "visa-categories.tsx",
    ];
    let links = 0;
    for (const f of files) {
      const src = readFileSync(`client/src/${f}`, "utf8");
      links += (src.match(/href=\{/g) ?? []).length;
      expect(src).toMatch(/DeadlineFeeBox|deadlineText|applicationFee|DeadlineFeeFacts/);
    }
    console.log(`external-link surfaces checked: ${files.length} files, ${links} href={ occurrences`);
    expect(links).toBeGreaterThan(40);
  });
});

describe("Account, inbox, install and Apple honesty (source guards)", () => {
  test("account Guide/favourites/inbox actions are per-account", () => {
    const server = readFileSync("server/src/actions.ts", "utf8");
    expect(server).toContain("deleteInterest");
    expect(server).toContain("getMyInbox");
    expect(server).toContain("markInboxRead");
    expect(server).toContain("eq(schema.userInterests.accountId, accountId)");
    expect(server).toContain("eq(schema.inboxReads.accountId, accountId)");
    const account = readFileSync("client/src/account-home.tsx", "utf8");
    expect(account).toContain("My Favourites");
    expect(account).toContain("My Inbox");
    expect(account).toContain("Edit / update answers");
    expect(account).toContain("Start new Guide / new data");
  });

  test("no fake APK/IPA/Apple login; real PWA + launch notes", () => {
    const install = readFileSync("client/src/pwa-install.tsx", "utf8");
    expect(install).toContain("Add to Home Screen");
    expect(install.toLowerCase()).toContain("no fake apk/ipa");
    expect(install).toContain("viyora-install-guide.txt");
    const gate = readFileSync("client/src/login-gate.tsx", "utf8");
    expect(gate).toContain("appleLoginConfigured()");
    expect(gate).toContain("Apple account login — at public launch");
    const config = readFileSync("client/src/auth-config.ts", "utf8");
    expect(config).toContain('APPLE_CLIENT_ID = ""');
    const html = readFileSync("client/index.html", "utf8");
    expect(html).toContain("apple-mobile-web-app-capable");
    expect(html).toContain("viewport-fit=cover");
  });
});
