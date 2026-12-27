// Unit tests for the shared server guards (run: bun test).
// These rules protect every account: real dates only, no secret-
// bearing keys in saved JSON, constant-time secret comparison,
// masked emails, and per-account abuse caps.
import { describe, expect, test } from "bun:test";
import {
  ACCOUNT_LIMITS,
  assertUnderLimit,
  hasSensitiveKey,
  isValidIsoDate,
  isoDateOrNull,
  jsonObjectString,
  maskEmail,
  timingSafeEqual,
} from "../server/src/guards";

describe("dates", () => {
  test("accepts real calendar dates", () => {
    expect(isValidIsoDate("2027-01-03")).toBe(true);
    expect(isValidIsoDate("2028-02-29")).toBe(true); // leap year
  });
  test("rejects impossible or free-text dates", () => {
    expect(isValidIsoDate("2027-02-29")).toBe(false);
    expect(isValidIsoDate("2027-13-01")).toBe(false);
    expect(isValidIsoDate("3 Jan 2027")).toBe(false);
    expect(isValidIsoDate("")).toBe(false);
  });
  test("empty string normalises to null", () => {
    expect(isoDateOrNull.parse("")).toBeNull();
    expect(isoDateOrNull.parse(null)).toBeNull();
    expect(isoDateOrNull.parse("2027-01-03")).toBe("2027-01-03");
    expect(() => isoDateOrNull.parse("2027-02-30")).toThrow();
  });
});

describe("saved JSON never carries secrets", () => {
  test("plain profile fields pass, including passport validity", () => {
    expect(hasSensitiveKey({ education: "BS", passport: "valid-5y" })).toBe(false);
    expect(jsonObjectString(1000).parse('{"field":"CS"}')).toBe('{"field":"CS"}');
  });
  test("secret-bearing keys are refused at any depth", () => {
    expect(hasSensitiveKey({ passportNumber: "x" })).toBe(true);
    expect(hasSensitiveKey({ nested: { iban: "x" } })).toBe(true);
    expect(hasSensitiveKey({ list: [{ otp: "123456" }] })).toBe(true);
    expect(() => jsonObjectString(1000).parse('{"cnic":"35202"}')).toThrow();
  });
  test("non-object JSON is refused", () => {
    expect(() => jsonObjectString(1000).parse("[1,2]")).toThrow();
    expect(() => jsonObjectString(1000).parse("not json")).toThrow();
  });
});

describe("secret comparison and masking", () => {
  test("timingSafeEqual", () => {
    expect(timingSafeEqual("abc", "abc")).toBe(true);
    expect(timingSafeEqual("abc", "abd")).toBe(false);
    expect(timingSafeEqual("abc", "abcd")).toBe(false);
    expect(timingSafeEqual("", "")).toBe(true);
  });
  test("maskEmail never shows the full address", () => {
    const masked = maskEmail("shahbaz.example@gmail.com");
    expect(masked).not.toContain("shahbaz.example");
    expect(masked).toContain("@gmail.com");
  });
});

describe("abuse caps", () => {
  test("under the limit passes, at the limit throws", () => {
    expect(() => assertUnderLimit(0, ACCOUNT_LIMITS.applications, "applications")).not.toThrow();
    expect(() => assertUnderLimit(ACCOUNT_LIMITS.applications, ACCOUNT_LIMITS.applications, "applications")).toThrow();
  });
});
