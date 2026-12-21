# Complaint Flow and Summary Agent Report (C0–C6)

- **Branch:** `complaints/phase-1`
- **Commits:**
  - `e9e2b87` — `complaints: C1, decisions and errata`
  - `f75e9c5` — `complaints: C2, schema`
  - `bbe1b56` — `complaints: C3, customer flow`
  - `ebec2e3` — `complaints: C4, admin queue`
  - `1ba059b` — `complaints: C5, summary worker (flagged off)`
- **Migration applied:** `20261221080000_add_complaints_fields` (3-step nullable → `pgcrypto` CSPRNG backfill → `NOT NULL` on Supabase `aws-0-eu-west-1.pooler.supabase.com`)

## Verification Summary

- **Complaint unit + integration tests:** `4 files, 18 tests passed`
  - `tests/unit/complaints-status.test.ts` (5 passed): all `ClaimStatus` labels, opaque 12-char hex codes, business-day deadlines excluding weekends & configured holidays, 48h window, magic-byte image checks.
  - `tests/unit/complaints-admin-actions.test.ts` (4 passed): role enforcement, designated handler check, claim race (`Already claimed`), written reason & partial refund validation, `SUPER_ADMIN`-only handler toggle.
  - `tests/unit/complaint-summary-worker.test.ts` (7 passed): forbidden PII/payment stripping (`R25`), flag-off no-op (`D-C6`, `AIP-29`), missing Q28 error gate, code-computed band + unknown flag dropping (`AIP-13`, `AIP-14`), strict retry + `MODEL_UNAVAILABLE` fallback (`AIP-20`, `AIP-21`), missing image support fallback (`AIP-30`), prompt-injection data delimiters (`R24`).
  - `tests/integration/schema-complaints.test.ts` (2 passed): unique `User.displayId` and default `User.isComplaintHandler = false`.
- **TypeScript (`tsc --noEmit`):** Zero errors in any C1–C5 complaint files. (Pre-existing onboarding/profile errors from `main` were left untouched per Option 1.)
- **ESLint & Prettier:** Passed cleanly on all complaint files (0 errors, 0 warnings).

## Safety Confirmations

- `AI_COMPLAINTS_ENABLED` is **unset / off** everywhere.
- `Q28` is recorded as `PLACEHOLDER(Q28)` (not approved). Enabling `AI_COMPLAINTS_ENABLED=true` throws at config load.
- Customer status page (`/complaints/[referenceCode]`) renders **only** `displayId`, `referenceCode`, `statusLabel` (`D-C5`), and `decisionReason` after a final decision. Non-owners and missing references both return `404 Not found` (`SEC-04`).
- No direct Flutterwave calls exist inside any complaint page or decision path (`R22`).

## Open Placeholders

- `PLACEHOLDER(Q24)` — complaint reviewers and daily review hours
- `PLACEHOLDER(Q28)` — NDPA 2023 cross-border AI transfer written approval
- `PLACEHOLDER(Q33)` — official public holidays list (`PUBLIC_HOLIDAYS` env config)
- `PLACEHOLDER(target)` — `K9b` monthly target share within 5 business days
