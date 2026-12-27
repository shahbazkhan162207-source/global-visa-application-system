# Security — Viyora

Viyora is guidance only: it never collects application fees or
documents, never applies or submits for anyone, and never asks for
passport/CNIC numbers, bank or card details, Gmail passwords, OTPs
or PINs. Documents are scanned and built on the user's own device.

## How accounts work

- Steps first, login in the middle: home country, purpose,
  destination and eligibility answers come before any login wall;
  login is compulsory before the Guide/result, with answers
  preserved across the login screen.
- Working sign-in today is email + password (email hashed + masked
  only, PBKDF2 password, lockout, one-time recovery key; no email
  reset codes until a real provider is connected).
- Public-launch login is Google (ID token verified server-side
  against Google's JWKS: signature, issuer, audience, expiry,
  verified email). No password is stored for Google users; the
  Google subject id and email are stored hashed, email also masked.
- Every personal row carries `account_id` and every query is
  account-scoped server-side. One user can never read another
  user's data; the admin panel is owner-only, checked on the
  server, and shows counts/groups/masked emails only.
- Saved JSON payloads are validated and refused if they carry
  secret-bearing keys (passport number, CNIC, IBAN, card, OTP…).
- Sessions are random tokens stored hashed, capped per account,
  and revocable (sign out everywhere; password change signs out
  other sessions). Login and other sensitive actions are
  rate-limited; legacy password accounts lock after repeated
  failures and use PBKDF2-hashed passwords.
- Email alerts need explicit consent, carry an unsubscribe token,
  and are never sent until the owner connects a provider.

## Reporting a problem

If you find a security issue, please contact the owner privately
before publishing details, with the page, steps to reproduce, and
what data (if any) was exposed. Do not test against other users'
accounts or data.
