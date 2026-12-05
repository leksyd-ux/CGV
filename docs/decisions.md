# Decisions and Environment Log

## Environment Versions (Checkpoint 1 — 2026-12-05)

No system tools required installation; all tools were already installed locally.

| Tool | Version | Notes |
|---|---|---|
| Node.js | `v24.16.0` | Current LTS release, pinned in `.nvmrc` (CS-13) |
| npm | `11.13.0` | Bundled with Node `v24.16.0` |
| Git | `2.50.1` (`Apple Git-155`) | Branch `scaffold/phase-0` created (GIT-01) |
| Docker | `29.9.1` (`build dfc520dcc2`) | Installed locally |
| PostgreSQL | `15.19` (`Homebrew`) | Running on `localhost:5432`; empty database `household_dev` created |

## Locked Stack and Allowed Extras (Checkpoint 2 — 2026-12-05)

Install command used:

```bash
npm install
```

Pinned/installed versions in `package.json`:

| Package | Version | Role |
|---|---|---|
| `next` | `16.5.0` | App Router framework (locked) |
| `react` / `react-dom` | `19.3.1` | UI runtime (locked) |
| `typescript` | `5.9.3` | Strict TypeScript (locked; `<6.1.0` required by `eslint-config-next`) |
| `tailwindcss` | `3.4.19` | Utility styling with `tailwind.config.ts` token mapping (locked) |
| `postcss` / `autoprefixer` | `8.5.34` / `10.7.1` | Tailwind CSS v3 build pipeline |
| `prisma` / `@prisma/client` | `6.19.3` | ORM and migrations matching PRD Section 10 `datasource` schema (locked) |
| `@supabase/supabase-js` | `2.120.0` | Supabase client SDK (locked) |
| `@supabase/ssr` | `0.12.7` | Next.js SSR cookie session helpers (locked) |
| `zod` | `4.6.7` | Server input validation (allowed extra) |
| `vitest` | `5.1.2` | Unit and integration test runner (allowed extra) |
| `@playwright/test` | `1.65.2` | End-to-end test runner (allowed extra) |
| `eslint` / `eslint-config-next` | `^9.39.0` / `16.5.0` | Linting (allowed extra) |
| `prettier` | `3.10.2` | Formatting (allowed extra) |

Not installed in Phase 0 (pending open questions in `AGENTS.md` Section 7): Flutterwave SDK, AI provider SDKs (Q11), SMS provider SDKs (Q8), error tracking (e.g., Sentry).

## Route Group Decision: `(auth)` (Checkpoint 2 — 2026-12-05)

`AGENTS.md` Section 4.3 lists `(customer)`, `(admin)`, and `(rider)` route groups under `src/app/`, and does not list `(auth)`. We add `src/app/(auth)/` (hosting `/sign-in`) so that:
1. Unauthenticated authentication routes (`/sign-in`) do not inherit `(customer)/layout.tsx`, which wraps authenticated customer screens (onboarding, dashboard, ordering) and will enforce customer session/navigation chrome.
2. Authentication pages remain cleanly separated from the public marketing landing page (`src/app/page.tsx`) without adding a `/auth/` URL prefix (`/sign-in` resolves directly at `/sign-in`).

## Open Questions Flagged in Phase 0

- **Checkpoint 5 Auth Resolution (2026-12-05):** User approved updating `PRD_v0.3_Household_Food_Pantry_App.md`, `AGENTS.md`, `docs/.agents/rules/security.md`, and `prisma/schema.prisma` to use **email and password sign-up/sign-in (no SSO)** via Supabase Auth, with **`+234` phone OTP verification deferred until completing a purchase (checkout CTA)**.
- **Schema Update (`defer_phone_verification`, 2026-12-05, DB-22):** `User.phone` changed to nullable (`String? @unique @db.VarChar(16)`) and `User.phoneVerifiedAt DateTime?` added so email/password users can sign up and complete onboarding before verifying a Nigerian phone number at checkout.
- **Q8 (SMS provider for Nigerian OTPs, 2026-12-05):** Built as a `PLACEHOLDER(Q8)` phone-OTP verification flow (via Supabase Auth + `RateLimit`) with the Nigerian SMS provider left unset until Q8 is answered.
- **Q13 (Delivery zones):** Still open; `DeliveryZone` starts empty, and onboarding/addresses render empty states until admin defines zones.
- **Brand palette (`PLACEHOLDER(brand-approval)`):** `design-tokens.css` v1.1 is the working palette pending owner approval (DS-03).

