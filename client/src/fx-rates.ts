/* Dated indicative exchange rates — the software tells the user a rate
   instead of asking them to type one (27 Dec 2026 user direction:
   "ye to hamara software ko batana chahiye, un se kyun pooch rahe ho?").
   Source: State Bank of Pakistan interbank close for 24 Dec 2026
   (latest close; SBP was closed 25 Dec + weekend), checked 27 Dec 2026
   via expresspakistan.pk foreign-currency table (USD 276.11, EUR
   294.90, GBP 352.46, AED 75.18, SAR 73.59; CAD 192.23, AUD 179.41,
   KWD 890.43 from 23 Dec 2026 figures). QAR is derived from its
   USD peg (3.64 QAR = US$1): 276.11 / 3.64 ≈ 75.85.
   These are indicative only — bank/open-market dealing rates differ
   by a few rupees. Every screen that uses them labels them with the
   date and lets the user optionally type their own bank rate. */
export const FX_CHECKED = "27 Dec 2026";
export const FX_SOURCE = "SBP interbank close 24 Dec 2026, checked 27 Dec 2026";

export const PKR_PER: Record<string, number> = {
  USD: 276.11,
  EUR: 294.9,
  GBP: 352.46,
  AED: 75.18,
  SAR: 73.59,
  QAR: 75.85,
  CAD: 192.23,
  AUD: 179.41,
  KWD: 890.43,
  PKR: 1,
};

export const SYMBOL_TO_CODE: Record<string, string> = {
  "€": "EUR",
  "£": "GBP",
  "$": "USD",
  "US$": "USD",
  AED: "AED",
  SAR: "SAR",
  Rs: "PKR",
};

/** Indicative PKR for one unit of `code`, or 0 when we have no dated rate. */
export function pkrPer(code: string): number {
  return PKR_PER[code.toUpperCase()] ?? 0;
}
