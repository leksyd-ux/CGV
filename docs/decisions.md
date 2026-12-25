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

## Auth Model Decision (audit P0-2 — confirmed 2026-12-11)

The PRD (Section 5, FR-001) defaults to **phone-first OTP sign-up**. The owner
approved a different model at Checkpoint 5 (see the "Checkpoint 5 Auth
Resolution" entry above). This entry records that decision so it is not read as
drift:

- **Chosen:** email + password sign-up/sign-in via Supabase Auth, with `+234`
  phone OTP **deferred until checkout**. No SSO. No custom password/OTP tables,
  generators, or hashers (R32).
- **Why:** defers the SMS-provider dependency (Q8) and the cost of an OTP on every
  sign-up, while still requiring a verified Nigerian phone before a purchase can
  complete.
- **Consequence:** `User.phone` is nullable and `User.phoneVerifiedAt` was added
  (`defer_phone_verification` migration, DB-22).
- **Status:** accepted by owner. If the owner prefers the PRD phone-first model,
  this must become an explicit PRD change before any code is altered.

## Marketing Copy Decision (audit P1-7 — confirmed 2026-12-11)

The landing page showed a "Made for real Lagos households" section with three
quotes attributed to "Lagos household". They were fabricated, not attributable to
real customers. The owner chose **full removal**:

- Deleted `src/components/marketing/testimonials-section.tsx`, its `dynamic`
  import/usage in `src/app/page.tsx`, and the `#testimonials` nav item in
  `src/config/site.ts`.
- Consequence: no social-proof section until real, consenting, attributable
  testimonials exist (R38, R39).

## Onboarding Completion Storage (audit P2-6 — confirmed 2026-12-11)

- Added `User.onboardingCompletedAt` (migration
  `20261210235112_add_user_onboarding_completed_at`).
- `resolveOnboardingCompleted` now derives completion from the database
  (`onboardingCompletedAt`, name, or address count) and no longer reads
  `user_metadata.onboarding_completed`.
- Why: Supabase `user_metadata` is user-writable, so it must not drive app state.

## Landing/Auth Merge (2026-12-11)

- Landing CTAs open an on-page auth dialog instead of navigating to a separate
  gradient auth page. The `EmailAuthForm` chunk is loaded with
  `next/dynamic` + `ssr: false` only after a CTA is clicked, so `/` stays static
  and ships without the auth form bundle.
- Removed the `auth-hero-backdrop`/`auth-glass` gradient placeholder (no longer
  used); standalone `/sign-in` and `/sign-up` remain for deep links, auth
  callbacks, sign-out, and no-JS fallback, restyled to match the landing page.
- While the dialog is open, a sibling `.auth-dialog-backdrop` layer fades and
  blurs the landing page, so the form is the only thing in focus. The native
  `::backdrop` stays transparent because Chrome does not render
  `backdrop-filter` on that pseudo-element.

## Sign-up Email Anti-Abuse (owner instruction — 2026-12-11)

- Sign-up rejects email addresses containing `+` (for example
  `franco+001@gmail.com`) so one mailbox cannot be used to create many accounts.
- Sign-in and password-reset keep accepting plus-addressed emails, so any account
  created before this rule is not locked out.
- Deviation from PRD FR-001 ("Valid email"): plus-addressing is a valid email
  form, but the owner chose to block it at registration. Reverse this entry if
  the PRD or the anti-abuse strategy changes.
- This is not a substitute for email confirmation or rate limiting; it only
  removes the cheapest alias trick.
- Dedicated sign-up rate limit (owner-chosen 2026-12-11): **5 sign-up attempts
  per IP per hour**, stored as `signup_ip:<ip>` in `RateLimit`. Sign-up no longer
  consumes the login quota, so account creation cannot lock out sign-in from a
  shared network. Sign-in keeps its 10-per-IP-per-minute limit (R34).

## Prisma Client Generation (2026-12-11)

A dev server started before the consent-column migration held a cached
`PrismaClient`, producing `Unknown field privacyAcknowledgedAt for select`. The
generated client on disk was current; the fix is a restart.

- `postinstall` now runs `prisma generate` so fresh installs always match the
  schema.
- `dev` now runs `prisma generate` before `next dev` so a restart picks up schema
  changes.






## Membership Pass Docs Alignment (2026-12-12)

- Added `docs/PRD_v0.4_Addendum_Membership_Pass.md`,
  `docs/rules-changes-membership-pass.md`, and `docs/ui-build.md` to the repo.
- Amended `AGENTS.md` (R47 current-phase wording, R50 to R53, Membership locked
  choice, Q29 to Q36 row), `docs/.agents/rules/{money-and-billing,security,
  database-schema,design-system-rule}.md` (MON-25 to MON-31, SEC-31 to SEC-33,
  DB-24 to DB-27, DS-31 to DS-33), and the checkout-flow,
  flutterwave-payments-and-refunds, and admin-data-change skills.
- Fixed stale paths in `docs/ui-build.md` (`docs/.agents/rules/`,
  `docs/.agents/skills/`, root PRD filename, `docs/ui-build.md`).
- Status: the addendum is still "Draft for owner approval." No Membership Pass
  code, schema model, or migration is added until the owner approves it. All
  membership rules are Phase 2 only and must not be built in Phase 1.
- Open placeholders: Q29 to Q36 (pass price, member window, rate/rounding,
  refund policy, terms, accounting, import shipping). Do not publish or sell a
  pass. PRD v0.3 text is left unchanged; the addendum governs only if approved.

## Onboarding Redesign and Brand Placement (2026-12-12)

- Redesigned onboarding as a full-page setup flow with the CGV logo pinned
  top-left, a progress indicator, marketing/education panels, and a prominent
  phone-verification card.
- Phone verification is promoted in onboarding but remains skippable. The
  existing `/verify-phone` OTP flow is linked; no OTP code or provider was
  added, and verification is still deferred to checkout per the locked auth
  choice.
- Free/paid comparison was intentionally not added. The PRD names the paid tier
  the Membership Pass and limits it to the Phase 2 pilot, so the owner chose to
  defer the pitch until Phase 2 approval.
- Every optional onboarding step now exposes skip and back paths. Privacy is
  still required before any profile or address data is saved.
- Added the logo to customer dashboard navigation, onboarding, and
  verify-phone. Marketing and auth screens already carried it.

## Owner Customization Decisions (2026-12-12)

- **Product name:** K&P (Kitchen and Pantry). The registered company remains
  Current Grace Ventures (CGV). Customer-facing copy uses K&P; legal/company copy
  uses Current Grace Ventures.
- **Brand palette:** approved as the existing beige + yellow tokens in
  `src/config/design-tokens.css`.
- **Customer navigation:** only Kitchen and Pantry, with the cart available from
  the dashboard. Orders, Addresses, and Account routes may remain for deep links
  but are removed from primary customer navigation.
- **Catalog operations:** seed a demo catalog for visual customization. Admin
  users must be able to add, update, unpublish, and publish dishes/products. The
  owner is the only ADMIN. Other staff should be supervisors/workers who manage
  goods and operations without owner-only powers.
- **Claims workflow:** owner reviews refund claims under option 1 (business
  bears refund/chargeback cost). Every claim is assessed by the AI evidence job;
  AI output never decides a refund (R22, R24).
- **Delivery schedule:** Monday, Thursday, and Saturday deliveries.
  - Orders Monday to Wednesday before 12:00 deliver Thursday.
  - Orders after Wednesday 12:00 to Friday 12:00 deliver Saturday.
  - Orders after Friday 12:00 to Sunday 12:00 deliver Monday.
  - Customer also selects a 2-hour delivery slot.
- **Delivery coverage:** mainland and island Lagos; farther locations cost more.
  Fees are per DeliveryZone, read from admin data, not hard-coded.
- **Riders:** in-house team, 2-3 riders at launch.
- **Pantry:** no minimum order. Pantry delivery is charged per zone. WET items
  are prepared-then-packaged and are not sold through the Pantry; Pantry is for
  DRY packaged goods.
- **Kitchen portions:** owner describes topperware sizes in litres, not fixed
  kilograms. Prices are fixed by the admin when a dish is uploaded. The current
  locked schema still uses KG_1/KG_2 and `price1KgKobo`/`price2KgKobo`; this is
  recorded as an unresolved schema conflict below.
- **Membership/free tier:** owner wants a free app-ethos tier and a paid tier
  with privileges. Membership Pass remains Phase 2 under the current PRD and
  addendum; no pass purchase or entitlement is built in Phase 1.
- **Legal/ops:** Current Grace Ventures is registered;   kitchen/import/NAFDAC/
  DPIA details are still in progress and deferred to counsel. Owner sources
  pantry products directly.
- **Infrastructure:** Hosted Supabase is currently **EU West** (`aws-0-eu-west-1`, per `.env.local` / project `hmadwfzvlqdjaqhucfcf`). Africa (Cape Town) was the intended preference but is not available in Supabase (checked 2026-12-15). Q9 remains open (region + counsel/NDPA transfer review); do not migrate regions without owner approval and a backup/restore plan. Lagos↔EU latency is a known risk; use local Supabase for dev speed. Flutterwave fee is read from config; 1.4% is a planning placeholder only. AI provider stays behind an interface. SMS provider stays configured in Supabase later. Background jobs are written to run every minute; scheduler choice deferred (A-28).
- **Nutrition:** dietary/allergen tags only; no nutrient-content claims (R21).
- **Customer interviews:** not done; keep assumptions marked as placeholders.
- **Logo:** K&P text wordmark with "Kitchen & Pantry" subtitle.

### Unresolved Conflicts From Owner Answers

1. **Portion model:** PRD/schema lock 1 kg and 2 kg portions with a generated
   2 kg price (R3). Owner wants admin-priced topperware sizes in litres, with
   2.5 litres or more orderable. Do not change the schema or portion enum until
   the owner approves an explicit PRD/schema change.
2. **Worker roles:** the locked `Role` enum is CUSTOMER, RIDER, ADMIN, and
   SUPER_ADMIN. Owner wants supervisors/workers with catalog and operations
   access while only the owner is ADMIN. This needs an approved role/permission
   model before worker admin access is built.
3. **Free/paid tier:** owner wants free and paid versions; the PRD limits paid
   membership to the Phase 2 Membership Pass pilot. Do not expose a paid tier in
   Phase 1 until the PRD/addendum is approved.
4. **Demo catalog data:** no approved demo dish/product list or prices yet.
   Use placeholders marked `// PLACEHOLDER(...)` only after the portion and
   catalog-data decisions are confirmed.

## Account Menu Panel (2026-12-12)

- The account trigger is a panel menu opened from the Account button beside
  Sign out in the customer header. The panel lists Profile, Orders, Cart, and
  Addresses, with the account name and email at the top.
- `Cart` links to `/dashboard#cart` so the cart opens from any customer page.
- `/account` remains a read-only records page: name, email, phone and
  verification status, marketing choice, privacy acknowledgement date, member
  since, and saved address count. This supports FR-049 data access.
- Editing name, email, phone, or marketing choice is **not** built. FR-006 is a
  Phase 2 Should item, so the view is read-only in Phase 1.
- Primary navigation stays Kitchen and Pantry per the Owner Customization
  Decisions.
- The Kitchen modal now uses the same swipable item row as the Pantry. Kitchen
  items use a monogram tile because the locked `Dish` model has no image field;
  adding dish images needs an approved PRD/schema change.

## Front Door, Gate, Pricing Core, and Address Book (2026-12-12)

- **Front door unified.** `DASHBOARD_NAV_ITEMS` now deep-links to
  `/dashboard#kitchen` and `/dashboard#pantry`. `DashboardExperience` opens the
  matching modal from the hash (the same pattern as `#cart`). The old
  `/kitchen` and `/pantry` empty shells were replaced with redirects so no
  route shows "not published" while the dashboard has items.
- **Real gate.** Vitest loads `.env.test` then `.env.local` via
  `tests/setup-env.ts`; `test:unit` and `test:integration` are separate;
  `db:validate`, `db:migrate`, `db:seed`, and `db:grant-super-admin` use Node's
  `--env-file-if-exists`.
- **Bootstrap.** `prisma/seed.mjs` seeds the six PRD-approved tags.
  `prisma/grant-super-admin.mjs` promotes an existing user to `SUPER_ADMIN` and
  writes an `AuditLog` row. There is still no demo catalog seed: MON-14/DS-20
  forbid publishing placeholder prices, and Q4 has no approved prices.
- **Pricing core.** `src/features/checkout/pricing.ts` implements R3 (2 kg bulk
  rule), FR-012 (cooked minimum), R7 (free delivery), and FR-025 (COD
  eligibility) as pure functions with tests. Checkout itself is not built.
- **Addresses.** FR-004 add/edit/delete is built with ownership-scoped writes,
  the five-address cap, and a block on deleting an address an order references.
  `isDefault` (FR-005) stays Phase 2 and has no control.
- **Blocked checkout items (do not guess):** the pantry minimum conflicts
  (owner says none, MON-07 says ₦10,000) and the owner delivery schedule
  (Mon/Thu/Sat, 2-hour slots) is not expressible in the current
  `DeliveryWindow` label/start/end without an agreed mapping. Flutterwave
  charge/verify also needs Q10 and sandbox keys. Those must be answered before
  the order/payment spine is written.

## Supabase Auth, Audit Trail, RLS, and Visual Hierarchy (2026-12-13)

- **Auth model:** Supabase Auth stays the only auth system (R32). Email
  confirmation is a one-time Supabase link; phone OTP stays in Supabase. No
  custom `crypto.randomBytes` OTP generator, OTP table, or code storage.
- **Verification status:** derived live from Supabase `email_confirmed_at` and
  `User.phoneVerifiedAt`; no new schema field. The customer layout refreshes
  session state on Supabase auth events and window focus.
- **Verification events:** initiation, success, failure, attempt count, and
  lockout are recorded in `AuditLog`/`RateLimit`. The OTP code and one-time
  token are never stored (SEC-16/R32).
- **Audit trail:** the existing append-only `AuditLog` is used for customer and
  system actions (auth, onboarding, addresses, cart). Entries store IDs,
  actions, and non-PII metadata only. Admin refund/order events follow with the
  payment spine.
- **Database connection:** the app was pointed at local PostgreSQL, not
  Supabase. `docs/supabase-setup.md` records the pooled/direct URLs, migration,
  seed, and admin bootstrap steps. Use `db:deploy`, never `migrate dev`, against
  Supabase.
- **RLS:** migration `20261213090000_enable_rls_deny_public` enables RLS on
  public app tables and revokes anon/authenticated grants. Prisma uses the
  server DB role; the browser never reads app tables directly.
- **Email casing:** email inputs are lowercased in the Zod schemas and in every
  service/callback write path.
- **Radius hierarchy (DS-34):** containers 20, controls/inline notices 12,
  tags/badges 8, circles full. Equal-height tiles use `h-full`/stretch.

## Portions, Staff Roles, and Demo Catalog (owner-approved 2026-12-13)

The owner answered the portion, staff-role, and demo-catalog questions. These
answers supersede the matching unresolved conflicts recorded on 2026-12-12.

- **Bowl portions:** owner approved admin-defined bowl sizes measured by
  topperware litres, with the admin setting each price during dish upload. The
  `DishPortion` model and the two `portionId` relations were added by migration
  `20261213011536_add_dish_portions_and_staff_roles`; legacy
  `Dish.price1KgKobo`/`price2KgKobo` and `CartItem.portionSize`/
  `SubOrderItem.portionSize` are retained for older records and backfilled.
- **R3 conflict:** the 2 kg bulk-price rule in `AGENTS.md` R3 no longer drives
  portion pricing. The portion-based cart uses the admin's stored
  `DishPortion.priceKobo`. The legacy `resolveTwoKgPriceKobo` helper remains
  unused by that path. The PRD/AGENTS wording still needs an explicit amendment;
  do not reintroduce R3 pricing for admin-defined portions.
- **Staff model:** owner is `SUPER_ADMIN`; staff administrators are `ADMIN`;
  operations leads are `SUPERVISOR`; catalog/operations staff are `WORKER`.
  `SUPERVISOR`, `ADMIN`, and `SUPER_ADMIN` may access operations; `WORKER`,
  `SUPERVISOR`, `ADMIN`, and `SUPER_ADMIN` may manage catalog. Only
  `SUPER_ADMIN` may grant `ADMIN` (R31). Every admin screen and action still
  checks the role on the server (R30).
- **Demo catalog:** owner approved marked placeholders: three dishes and six
  DRY pantry products. Prices, images, and sourcing notes are
  `PLACEHOLDER(Q4)` examples to replace before launch. The pantry catalog remains
  DRY-only; no WET product is sold through Pantry.
- **Free/paid tier:** stays a Phase 2 plan. No pass purchase, entitlement, or
  paid pricing code is added in Phase 1.

## Impeccable Skill Install (2026-12-13)

- Installed Impeccable v4.13.11 (Apache-2.0) for OpenCode with the official
  installer: `.opencode/skills/impeccable/` and `.opencode/commands/impeccable.md`.
- Detector ignore: `cream-palette`. The beige `background` token is the
  owner-approved K&P palette (DS-03). Do not change the palette to satisfy the
  detector; the brief and AGENTS.md win.
- Applied the detector's findings: removed the hero eyebrow chip, flattened the
  nested hero cards and the Pantry classification box, and added
  `text-balance`/`text-pretty` to marketing headings and body copy.
- The skill is advisory. AGENTS.md, the PRD, and the locked design tokens still
  decide what ships.

## Checkout Flow Shape (2026-12-13, plan only, not built)

- **Job and audience:** a signed-in customer with items in the one shared cart
  decides to complete the purchase. Mode is Operate: scan the order, resolve
  blockers, pay. Primary task is "confirm what I am buying and where it goes,
  then pay once."
- **Outcome and proof:** order review with server-authored line items,
  subtotal, zone delivery fee, free-delivery treatment, and total; address and
  delivery-window choice; a payment step that creates one Flutterwave charge
  against the Order. Success is a server-verified payment that moves the order
  to CONFIRMED. No client-supplied price, total, or fee is accepted (R2, R7).
- **Direction:** cart drawer's footer leads to `/checkout`. Desktop is a
  two-column review (lines + address on the left, sticky order summary on the
  right); mobile is a single column with a sticky summary CTA. Inline notes
  state the cooked minimum (FR-012/R4), COD eligibility and cap (FR-025/R5),
  free delivery above NGN 25,000 (R7), the 15-minute hold (R12), and phone
  verification before purchase. Visual world stays the incumbent beige/yellow,
  Fraunces + Nunito Sans.
- **Scope and boundaries:** planning only in this pass. Do not write the order
  or payment spine yet. Blocked on Q10 and sandbox keys, the pantry minimum
  conflict, and the Mon/Thu/Sat + 2-hour slot mapping into `DeliveryWindow`.
  Do not build Membership Pass, claims, or refunds here.
- **States and ranges:** empty cart, missing address, unverified phone, cooked
  subtotal below minimum, pantry present so COD is unavailable, total above the
  COD cap, free delivery reached, zone fee load failure, payment pending,
  payment failed, payment verified. Cart lines range from 1 to many; totals are
  integer kobo end to end.
- **Interaction and layout:** each line shows quantity, unit price, and line
  total. The summary updates only from server results. The pay control stays
  disabled with a plain reason until prerequisites pass. After charge creation,
  the customer goes to Flutterwave hosted checkout; card data never enters the
  app (R36).
- **Constraints:** R1, R2, R4, R5, R7, R8, R12, R13, R36. Server computes every
  amount; the webhook verifies signature and is idempotent; stock decrements
  only on confirmation.

## Storefront Routes and Cart Visibility (2026-12-13)

- **Route promotion:** the owner reversed the 2026-12-12 modal decision for
  Kitchen and Pantry. `/kitchen` and `/pantry` are now real storefront routes
  with responsive product grids, not hash-opened dashboard modals. Primary
  navigation still shows only Kitchen and Pantry.
- **Shared cart:** a client `CartProvider` + `StorefrontShell` keeps the cart
  visible on the dashboard, Kitchen, and Pantry routes. `/dashboard#cart` still
  opens the cart dialog from the account menu.
- **Checkout:** the cart remains review-only in this pass. The checkout flow is
  shaped in the section above and is not built; no order/payment code was added.

## Payment Spine Decisions (2026-12-13)

- **Pantry minimum:** ₦10,000 (1,000,000 kobo). The owner confirmed MON-07
  despite the earlier "no pantry minimum" note. Checkout blocks pantry baskets
  below this.
- **Delivery slots:** seed standard 2-hour windows (08–10, 10–12, 12–14,
  14–16, 16–18) for each active DeliveryZone. The Mon/Thu/Sat cutoffs live in
  code; capacity remains admin data in DeliveryWindowCapacity.
- **Flutterwave:** build a fetch-based charge/verify adapter now. The owner adds
  sandbox keys. Unit tests use a fake gateway; never call Flutterwave in tests.
- **COD:** a COD order stays PENDING_PAYMENT until an admin accepts it. Admin
  acceptance confirms the order, decrements stock, and leaves the Payment
  PENDING until the rider records the cash proof at delivery (R44).

## Admin Provisioning (owner-requested 2026-12-13)

- The first owner is created or claimed once at `/admin-login`. A server-only
  `ADMIN_SETUP_TOKEN` gates setup, and the setup path closes as soon as a
  `SUPER_ADMIN` exists. No public admin self-signup is allowed.
- Additional admins create a normal K&P account first. The `SUPER_ADMIN` then
  grants `ADMIN` from `/admin/staff` (R31). No service-role user creation,
  password storage, or code-based role conversion is used.
- This is a minimal early implementation of FR-043 at the owner's request;
  rotate `ADMIN_SETUP_TOKEN` after the owner account exists.

## Product Maturity Slice (owner-approved 2026-12-15)

- Added `DeliveryArea` records under `DeliveryZone` and an optional `Address.areaId` with legacy free-text fallback. Customers select an area when available; admin manages coverage areas from the zone detail page.
- Added `Address.isDefault` handling: the first saved address is default, customers can set another default, and checkout preselects it.
- Added optional `Dish.imageUrl`/`altText`. Catalog media uploads use a public Supabase Storage bucket (`catalog-media`) through the authenticated Supabase session and storage RLS; staff upload/update/delete is checked by a narrow `public.is_catalog_staff()` SECURITY DEFINER function. URL entry remains as fallback.
- Rebuilt `/account` as an edit-capable settings page for name, marketing preference, verification status and security links. Data access/deletion requests remain deferred.
- Fixed admin order search/date filters, added pagination and admin/customer order detail pages.
- Remaining workstreams still to schedule: tag review/assignment, capacity calendar, staff directory/audit filters, claims/refunds, rider/dispatch, notifications and privacy requests.

- Seeded two launch zones (`Lagos Mainland`, `Lagos Island`) and all 20 Lagos Local Government Areas for address selection. Zone fees in `prisma/seed-areas.mjs` are `PLACEHOLDER(Q13)` values to replace in Admin -> Delivery.

## Simpler Auth and Delivery (owner-approved 2026-12-15)

- Phone number is ordinary contact data. Removed the phone-verification gate from checkout/order creation, onboarding and account settings; phone is editable from `/account`. `/verify-phone` now redirects to `/account`.
- Delivery is a normal address -> checkout -> deliver flow. Removed delivery-day cutoffs, two-hour slot selection, slot capacity blocking and the admin capacity UI. Zones, LGAs and zone fees remain.
- Migration `20261215030000_make_delivery_window_optional` makes `SubOrder.windowId` and `SubOrder.scheduledDate` nullable so new orders do not require a slot; legacy order window data is retained.

## Checkout Simplification (owner-approved 2026-12-15)

- One overall order minimum of ₦4,500 (default one-bowl minimum) replaces separate Kitchen and Pantry minimums. Both services count toward the overall minimum.
- Delivery fee is always the chosen zone fee and is added at checkout; the free-delivery threshold is no longer applied.
- Cart access is limited to the dashboard; Kitchen/Pantry and other customer pages no longer render the cart bar or an account-menu Cart link.
- Order creation uses a single nested transaction with a 30-second timeout to avoid Supabase pooler transaction timeouts.

## Email Delivery Provider (owner choice MAIL-01, 2026-12-20)

- Resend is the chosen email delivery provider for app-side transactional email.
- Supabase Auth remains the only auth system. Email confirmation, recovery and
  password-reset messages stay owned by Supabase; Resend SMTP credentials are
  configured in Supabase Auth for branded delivery. No custom token or OTP
  sender is added to the app (R32).
- App-side Resend use is limited to transactional notifications behind the
  notifications module. FR-046 (order confirmation and receipt email) remains
  a Phase 2 Should item; pulling it into Phase 1 needs separate explicit scope
  approval.
- No npm dependency was added. Delivery uses Resend SMTP for Supabase Auth and
  the Resend REST API through `fetch` for app-side notifications.

## Mail Flow Implementation (MAIL-01, owner-approved 2026-12-20)

- Local Supabase Auth now requires email confirmation and uses Resend SMTP via
  `RESEND_API_KEY` and `RESEND_FROM_EMAIL` from `.env.local`.
- The verification email uses `supabase/templates/confirmation.html` with the
  subject "Verify your email".
- A successful email verification queues one `WELCOME_SIGNUP` notification with
  deterministic idempotency key `WELCOME_SIGNUP:<supabaseUid>:EMAIL:v1`.
- The scheduled job sends queued email notifications through Resend REST using
  `fetch`. Failed sends retry up to three times, then write an audit entry.

## Open question Q-NEW-EMAIL-GATE (2026-12-20)

- Owner asked whether an unverified user may enter the dashboard but be kept
  there until email verification, and whether ordering must also be blocked.
- PRD v0.3 FR-001 delegates email verification to Supabase Auth. FR-002 requires
  a verified Nigerian phone number before purchase completion. The PRD does not
  define an app-level dashboard lock or order block for unverified email.
- Options: (1) enable hosted Supabase Confirm email only, so unverified users do
  not receive a session; (2) add a dashboard banner plus server-side order block
  for unverified email, which requires a PRD change; (3) leave app behavior as-is.
- Resolved 2026-12-20: owner revised option (2) to order-only locking. FR-001
  requires the server-side order block for unverified email; customer screens,
  including the dashboard, remain usable. Supabase Confirm email remains the
  source of `email_confirmed_at`; no custom email token, OTP table, or sender was
  added.

## Complaint Flow and Summary Agent Decisions (2026-12-21)

All entries below were **approved by product owner** on 2026-12-21:

| ID | Decision | Date | Status |
|---|---|---|---|
| D-C1 | Customers only submit a complaint. A super admin or designated admin answers it. | 2026-12-21 | Approved by product owner |
| D-C2 | Admin claims a complaint within 24 hours of submission (K9a). | 2026-12-21 | Approved by product owner |
| D-C3 | Customer receives a decision within 3 to 5 business days (K9b). | 2026-12-21 | Approved by product owner |
| D-C4 | Customer sees only: the Customer ID, the complaint reference, a status label, and, after a decision, the admin's written reason. | 2026-12-21 | Approved by product owner |
| D-C5 | Status labels: "Under review" for SUBMITTED, ASSESSED, IN_REVIEW, MORE_EVIDENCE_REQUESTED. "Approved" for APPROVED and PARTIALLY_APPROVED. "Rejected" for REJECTED. CLOSED shows "Approved" or "Rejected" from the final decision. | 2026-12-21 | Approved by product owner |
| D-C6 | The AI summary runs only when `AI_COMPLAINTS_ENABLED=true`. It is off by default. Turning it on needs Q28 answered in writing (AIP-29). | 2026-12-21 | Approved by product owner |
| D-C7 | Customer ID is a random display ID, never the database UUID (SEC-16). | 2026-12-21 | Approved by product owner |
| D-C9 | Q28 cross-border AI transfer (NDPA 2023) approved by product owner on 2026-12-23 for complaint-summary advisory only (DeepSeek OpenAI-compatible API). Payload minimized per R25/AIP-06 (no name/phone/address/location/payment). AI is advisory only and never decides refund/status (R22/R23). | 2026-12-23 | Approved by product owner (chat) |
| D-C8 | Designated admin is a flag on the admin account, granted only by a super admin (same pattern as FR-043). | 2026-12-21 | Approved by product owner |

- **Q24 (complaint reviewers and hours):** `PLACEHOLDER(Q24)` — pending confirmation of named reviewers and daily review hours.
- **Q28 (cross-border AI transfer under NDPA 2023):** Approved by product owner on 2026-12-23 for complaint-summary advisory use with DeepSeek (minimized payload per R25). `AI_COMPLAINTS_ENABLED` may be enabled only with configured `AI_MODEL`/`AI_API_KEY`/`AI_BASE_URL`; AI remains advisory (D-C9/AIP-29).
- **Q33 (public holidays for business-day deadlines):** `PLACEHOLDER(Q33)` — pending official holiday list configuration.


## Website Feature Audit — ASK Items (2026-12-25)

1. **Site search (`FR-018`):** Should we build a search bar across Kitchen and Pantry? Recommendation: **Do not build yet** — catalogue filters already cover Phase 1 (`FR-018`), and personalized search is out of scope (`R47`).
2. **Contact button (`FR-055`):** Should we add a general contact button? Recommendation: **Do not build** — the complaint flow (`FR-055`) is the sole support route in Phase 1.
3. **Cookie banner (PRD 7.5):** Should we add a cookie consent banner? Recommendation: **Do not build** — only essential auth/session cookies are used; no analytics or marketing cookies exist.
4. **FAQ sections (`CS-20`):** Should FAQ copy on the marketing page be expanded or moved? Recommendation: **Keep as-is** until any new FAQ copy is approved in the PRD.
5. **Back to top:** Should we add a back-to-top button on long Pantry lists? Recommendation: **Defer** — not in the PRD; add only if catalogue length grows.
6. **Print stylesheet:** Should we add a print stylesheet for order receipts? Recommendation: **Defer** — not in the PRD; customers can view receipts online.
