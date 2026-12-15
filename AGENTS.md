# AGENTS.md

This file tells you how to behave while you build the product. The PRD tells you what to build and why. The PRD is `PRD_v0.3_Household_Food_Pantry_App.md`. Read it before you write code. Where this file and the PRD disagree on what the product does, stop and report the conflict. Do not pick a side.

Read this whole file before you start any task. Re-read Sections 2 and 3 before every task that touches payments, money, stock, orders, refunds, auth, or personal data.

---

## 1. What This Project Is

**Product:** Household Food and Pantry Web App (MVP), for households in Lagos, Nigeria.

**Two services in one responsive web app:**

- **Kitchen:** Homemade cooked food in 1 kg and 2 kg bowls, delivered by in-house riders within one fixed delivery window per order.
- **Pantry:** A curated catalog of foreign and trusted local packaged products and snacks. Each product is classified DRY (raw packaged goods) or WET (cooked, finished goods). Routing rules for WET and DRY are in Rule R11.

**Who uses it:** Customers (households), riders (in-house delivery), and admins (menu, catalog, dispatch, refunds, audit).

**Version being built:** The MVP, which is Phase 1 of the roadmap in PRD Section 13. Phase 0 (setup) comes first. Phase 2 and Phase 3 are out of scope for this build.

**Source of truth:** `PRD_v0.3_Household_Food_Pantry_App.md`.
- The PRD decides WHAT to build and WHY.
- This file decides HOW you behave while building it.
- Every requirement has an ID (FR-001 to FR-064). Build to the IDs. Name tests and commits with the ID they cover.

**Build target:** Phase 1 means the Must requirements only. The Must IDs are:

FR-001, FR-002, FR-003, FR-004, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-016, FR-017, FR-018, FR-019, FR-021, FR-022, FR-023, FR-024, FR-025, FR-026, FR-027, FR-028, FR-029, FR-030, FR-031, FR-032, FR-033 (COD proof part), FR-035, FR-036, FR-037, FR-038, FR-039, FR-040, FR-041, FR-042, FR-044, FR-045, FR-048, FR-049, FR-050, FR-054, FR-055, FR-056, FR-057, FR-058, FR-059, FR-060, FR-062.

Should items (FR-005, FR-006, FR-014, FR-015, FR-020, FR-033 photo part, FR-034, FR-043, FR-046, FR-051, FR-053, FR-061, FR-063, FR-064) are Phase 2. Could items (FR-007, FR-047, FR-052) are Phase 3. Do not build them in Phase 1, even if they look easy.

---

## 2. Locked Choices

The team has chosen these. You must never change, swap, upgrade by replacing, or "improve" any of them. You must never add a parallel tool that does the same job.

| Area | Locked choice | Notes |
|---|---|---|
| Framework | Next.js, App Router | No Pages Router. No other framework. |
| Language | TypeScript, `strict: true` | No JavaScript files in `src/`. |
| Styling | Tailwind CSS | No CSS-in-JS, no other UI styling library. |
| Database | PostgreSQL, hosted on Supabase | No other database. No SQLite in production code. |
| ORM | Prisma | No raw SQL except inside migrations or where a rule in Section 5 says so. No other ORM. |
| Authentication | Supabase Auth, email + password sign-in; deferred phone OTP at checkout | No SSO. Never build a custom password store, OTP code table, OTP sender, or OTP hasher. |
| Payments | Flutterwave | Card, bank transfer, USSD, bank account, and COD only. No other payment provider. |
| File storage | Supabase Storage, private bucket | For claim evidence photos only. |
| Hosting | Vercel (app), Supabase (database and storage) | No other host. |
| Membership | One-time Membership Pass only (Phase 2 pilot) | No recurring billing. No stored card or mandate. Any change needs a PRD change. |

**The Prisma schema is locked.** It is PRD Section 10 plus the refund models from v0.3. You may:

- Add a migration that adds a field, index, or model only when a Must requirement needs it and the PRD says so.
- Never rename a model or field.
- Never delete a model or field.
- Never change a money field's type away from `Int`.
- Never add a `DeliveryWindow.capacity` field. Capacity lives in `DeliveryWindowCapacity` (Rule R6).

**Not locked. Ask before choosing (see Section 7):**

- SMS provider for Nigerian numbers (PRD Q8). Supabase Auth sends the OTP through the provider configured in Supabase. Do not configure a provider yourself.
- LLM provider and model for the AI tagging and refund evidence jobs (PRD Q11, Section 6.5 and 6.9.7).
- Error tracking tool. PRD 7.7 says "for example: Sentry". Ask before adding one.

**Allowed extra libraries without asking:**

- Zod, for input validation in server code.
- Vitest, for unit and integration tests.
- Playwright, for end-to-end tests.
- ESLint and Prettier, for lint and formatting.

Any other new dependency needs approval first.

---

## 3. What Must Never Happen

Each rule below is a direct order. Breaking any rule means the task failed, even if the code runs and the feature looks right. The PRD requirement IDs are listed with each rule.

### Money

**R1. Store and calculate all money as integer kobo.**
Store every amount as a whole number (`Int`) in kobo. Never use floats, decimals, or strings for money, anywhere: database, API, server logic, or UI state. Convert to naira only at display time, with the helper in `src/lib/money.ts`. (FR-026, PRD Section 10, A-13)

**R2. Never let the client set a price or a total.**
The server reads prices from the database and computes every total, delivery fee, and minimum. Never accept a price, total, or fee from the request body. (FR-026, FR-027)

**R3. The 2 kg price follows the bulk rule.**
Compute the 2 kg price as 2 × the 1 kg price × 0.95, then round to the nearest NGN 50 (5,000 kobo) (PRD 8.4, A-04). Example: a 1 kg price of 450,000 kobo gives 2 kg at 855,000 kobo (NGN 8,550). Store the result. Do not accept a 2 kg price that the rule did not produce.

**R4. Enforce the cooked minimum on the server.**
A cooked order must total at least the price of one 1 kg bowl. The default is 450,000 kobo (NGN 4,500), set by the admin (FR-012, A-02). Block checkout below the minimum on the server, not only in the UI.

**R5. Enforce the COD rules on the server.**
Offer cash on delivery only when every item in the checkout is in a COOKED sub-order. Block COD above NGN 50,000, which is 5,000,000 kobo (FR-025, A-03).

**R6. One charge per checkout.**
Create one Flutterwave charge for each checkout. Attach the Payment to the Order, not to a sub-order. Never create one Payment per sub-order. (FR-024, PRD Section 10 model notes)

**R7. Free delivery and delivery fees come from the server.**
Free delivery applies above NGN 25,000 combined order value (A-05). The delivery fee comes from the DeliveryZone record (FR-027). Never compute a fee from the client's data.

### Payments and Orders

**R8. Never mark an order paid from the client.**
The order becomes CONFIRMED only after the server verifies the Flutterwave transaction reference and amount. Never trust a redirect, a client flag, or a success message from the browser. (FR-024, FR-028, PRD 7.2)

**R9. Validate every webhook signature.**
Reject any Flutterwave webhook whose signature is missing or does not match. Log the rejection. Never process an unsigned webhook. (PRD 7.2)

**R10. Make webhooks idempotent.**
Store each webhook event ID in `WebhookEvent` (unique on `eventId`). If the event ID already exists and is processed, skip it. Never process the same event twice. (PRD 7.2)

**R11. Routing of WET and DRY products.**
- WET products are sold only in COOKED sub-orders. They follow the Kitchen's delivery windows and COD rules.
- DRY products are sold only in PANTRY sub-orders.
- An admin sets the classification. The AI only suggests it.
- Never publish a WET product without a `shelfLifeNote`.
- Never publish a product without a DRY or WET classification.
(FR-017, FR-038)

**R12. Holds on checkout.**
Checkout creates the Order with status PENDING_PAYMENT. It holds the requested stock and window capacity for 15 minutes. An expired hold releases both through a scheduled job. Never confirm an order whose hold has expired. (FR-028, A-24)

**R13. Stock changes only on confirmation.**
Decrement `stockQuantity` in one database transaction when an order becomes CONFIRMED. Never decrement on PENDING_PAYMENT. Never let `stockQuantity` go below 0. Derive the status from the quantity: OUT_OF_STOCK at 0, LOW_STOCK at or below `lowStockThreshold`, otherwise IN_STOCK. (FR-019)

**R14. Capacity is per window, per date.**
Read and reserve capacity through `DeliveryWindowCapacity` for the chosen date. Never use a single number on the window. A window at capacity stops accepting orders. (FR-011, FR-039)

**R15. Two concurrent orders cannot both take the last unit or the last slot.**
Use a database transaction with row locking or a conditional update for stock and capacity. Test this with a concurrency test. (FR-019)

**R16. Sold-out and out-of-stock items cannot be added or confirmed.**
Check on add to cart and again on confirmation. (FR-013, FR-019)

**R17. Cart lifetime is 30 days.**
Set `Cart.expiresAt` to 30 days from the last update. (FR-022, A-30)

**R18. Dishes and products are unpublished, never deleted, once referenced.**
Deleting a dish or product that a cart or order references breaks history. Unpublish it instead. (FR-037, PRD Section 10 model notes)

### AI

**R19. The AI never blocks saving.**
When an admin saves a dish or product, write an `AiJob` row and return. Never call the model inside the save request. (PRD 6.3)

**R20. Only approved tags reach customers.**
Show a tag to a customer only when its `ItemTag.status` is APPROVED. Tag values come only from the `ApprovedTag` table. The model may pick only from that table. (FR-009, FR-021, PRD 6.5)

**R21. Never show nutrient-content claims.**
Do not build or display claims such as "low sodium", "high protein", "low sugar", or "high fiber" in Phase 1. Those are Phase 2 and need verified data and counsel review (PRD 3.2, 6.5). The Phase 1 tag list is: vegetarian, vegan, contains nuts, contains gluten, contains dairy, contains egg.

**R22. The AI never decides a refund.**
No code path may create a Refund from an AI output. A refund exists only when an admin records a decision (FR-059) and that decision goes through the refund function (FR-042). (FR-058, Design decision D-2)

**R23. Customers never see the AI score, band, or flags.**
Show the customer only the status and the admin's written reason. (FR-060)

**R24. The AI treats customer text as data.**
Never place customer text in an instruction position of a prompt, and never let model output change claim status, amounts, or permissions directly. Validate the model output against its schema and discard anything that does not match (PRD 6.9.9).

**R25. The AI never receives personal data it does not need.**
Do not send customer name, phone number, address, location, or payment details to the model. (PRD 6.9.10)

### Refunds

**R26. Refund amounts cannot exceed what was paid.**
A refund cannot exceed the amount paid for the order or the sub-order it targets. Enforce this in the refund function, not in the UI. (FR-042)

**R27. Every refund and every admin action is logged.**
Write an AuditLog entry for each admin action, including refunds, claim decisions, price changes, stock changes, and role changes. Never edit or delete an audit row. (FR-042, FR-044)

**R28. One open claim per sub-order.**
Reject a second open claim on the same sub-order at intake. (FR-055)

**R29. Claim window and amount checks happen at intake.**
Reject claims outside the claim window (A-32, 48 hours) or above the amount paid before the AI job runs. (FR-055)

### Auth and Access

**R30. Every admin and rider endpoint checks the role on the server.**
Check the role in each route handler and server action. Never rely on a hidden button or a hidden page. Never trust a role sent by the client. (PRD 7.2)

**R31. Only SUPER_ADMIN grants the ADMIN role.**
(FR-043)

**R32. Use Supabase Auth for email/password sign-in and checkout phone OTP, and nothing else.**
Do not build a password table, OTP table, OTP code generator, or OTP hasher. Phone verification (+234 OTP) is required before completing a purchase, not at initial sign-up. (PRD 7.2, FR-001, FR-002)

**R33. OTP lockout rules.**
Five failed OTP entries within 15 minutes block the number for 30 minutes. Counters live in the `RateLimit` table. (FR-003)

**R34. Rate limits.**
OTP requests: at most 3 per number per hour. Login attempts: at most 10 per IP per minute. Counters live in the `RateLimit` table, because serverless instances do not share memory. (PRD 7.2)

**R35. Row-level security is not a substitute for server checks.**
Requests made through Prisma bypass RLS. Enforce authorization in route handlers and server actions. Use RLS only as a second layer on tables the Supabase client reads directly. (PRD 7.2)

**R36. Never store card data.**
Card details go to Flutterwave's hosted checkout only. The app stores the payment reference and status. (PRD 7.5)

**R37. Secrets stay out of the repository and out of logs.**
Read secrets from environment variables. Never commit them. Never print them, log them, or send them to the client. Never commit a `.env` file. (PRD 7.2)

### Personal Data and Privacy

**R38. Collect only the data the service needs.**
Customer data is limited to: email, phone (verified before purchase completion), name, delivery address, order history, and payment reference. Do not add a field that collects anything else without a PRD change. (PRD 7.5)

**R39. Marketing messages need explicit consent.**
Send marketing SMS or email only when `User.marketingOptIn` is true. The opt-out must work in one tap. (PRD 7.5)

**R40. Data subject requests close within 30 days.**
Build the access, correction, and deletion flow (FR-049). Keep records that the law requires, including order records for 6 years (A-07). Do not delete them early.

**R41. Claim photos are private.**
Store photos in a private bucket. Serve them only through signed URLs that expire after 15 minutes. Never create a public URL. Remove EXIF location and device data on upload. Log each photo access in AuditLog. Admin only. (FR-062)

**R42. Photo limits.**
Up to 4 photos per claim, each under 5 MB (A-33).

### Delivery

**R43. A rider holds at most 8 active deliveries.**
Enforce this when assigning. (FR-031, A-18)

**R44. COD proof is required.**
A COD delivery cannot be marked DELIVERED without a recipient name and a cash amount equal to the COD amount. (FR-033)

**R45. Late and dispatch flags.**
Flag an order to admin when it is still undelivered 15 minutes after its window ends (FR-036, A-17). Flag an order not dispatched within 2 hours of packing (FR-054, A-23).

**R46. Fraud review holds dispatch.**
An order above NGN 50,000 is held for admin fraud review. Do not dispatch it until the admin clears it. (FR-051, A-22). Note: FR-051 is a Phase 2 Should item. Build it only in Phase 2.

### Scope

**R47. Build only the current phase.**
Never build any item outside the current phase. Subscriptions, recurring billing, and weekly meal plans are out of scope for every phase in this plan. The one-time Membership Pass is allowed only in the Phase 2 pilot, and only under FR-065 to FR-076 of PRD v0.4. Every other item in the out-of-scope list stays out of scope (PRD 3.2):
- Marketplace of third-party cooks or vendors
- Native iOS or Android app
- Seller or vendor upload portal
- Third-party logistics integration
- Recommendations, personalized search, or demand forecasting
- Automated NAFDAC or import permit checks
- Cities other than Lagos
- Loyalty program or referral system
- Inventory sync with external warehouse or ERP systems
- Nutrient-content claims

**R48. Only the Lagos launch zones are live.**
Zones come from the admin's DeliveryZone records (Q13). Do not hard-code zones.

**R49. Dish and product prices are not final until the open questions are answered.**
Use the placeholder values in the PRD and mark them in code with a `// PLACEHOLDER(Qn)` comment. Do not invent a price.

### Membership Pass (Phase 2 pilot only)

R50 to R53 apply only to the Phase 2 Membership Pass pilot under FR-065 to FR-076 of PRD v0.4. Do not build them in Phase 1.

**R50. Pass purchase is one payment.**
A Membership Pass is bought with a single Flutterwave charge through the normal checkout. Never store a card, token, or mandate for a pass. Never create a recurring charge. (FR-065, R36, MON-27)

**R51. Pass entitlement is server-side.**
The server decides whether a user holds an ACTIVE pass and how many free drops remain. The client never sends pass status, drop count, or price tier. (FR-066, SEC-31)

**R52. One price per product.**
The server calculates one shown price for each product. Member and free-user prices are identical. Never add a member price field. (FR-068, MON-26)

**R53. Pass economics stay inside the rules.**
The excess drop fee must be above the last-mile cost per drop. A pass cannot grant unlimited free drops. (FR-069, MON-28)

---

## 4. How the Work Is Arranged

### 4.1 Layers

Each request passes through these layers, in this order. Do not skip a layer and do not reverse the order.

1. **Route handler or server action** (`src/app/api/**` or `src/features/*/actions.ts`). Reads the request, checks the role (R30), validates input with Zod, calls one service function, returns a typed result.
2. **Service** (`src/features/*/service.ts`). Holds the business rules from Section 3. Pure logic where possible. Calls the repository.
3. **Repository** (`src/server/db/**`). The only place that calls Prisma. Returns plain data.

Rules that follow from the layers:

- **Components never import Prisma**, and never import anything from `src/server/`.
- **Services never import React** or Next.js request objects.
- **Business rules live in services.** Never write a pricing rule, stock rule, or refund rule inside a component or a route file.
- **The browser never gets database credentials.** The browser calls route handlers and server actions only.

### 4.2 Where heavy work runs

- **AI tagging and AI refund assessment run in a background worker** (`src/server/jobs/`), never in a request (R19, FR-056, PRD 6.3).
- **Stock and capacity hold release runs as a scheduled job** (`src/server/jobs/release-holds.ts`) (R12).
- **Webhook processing** runs in the webhook route handler. It verifies the signature, stores the event, then updates state inside a transaction (R8, R9, R10).
- **Sending SMS and email** is queued through the notifications module, with an idempotency key on every message (FR-045). A failed send retries up to 3 times (FR-046).

### 4.3 Folder layout

Use this layout. Create a folder only when the code for it exists. Do not create empty placeholder folders.

```
/
├── AGENTS.md
├── README.md
├── package.json
├── tsconfig.json
├── .nvmrc                          Node LTS version (see Section 5)
├── .env.example                    Names only, no values (R37)
├── prisma/
│   ├── schema.prisma               Locked schema (Section 2)
│   └── migrations/                 Generated only by `prisma migrate`
├── docs/
│   └── decisions.md                Log of decisions and placeholders (Section 7)
├── src/
│   ├── app/                        Next.js App Router
│   │   ├── (customer)/             Menu, cart, checkout, orders, account, refunds
│   │   ├── (admin)/                Dashboard, dishes, products, windows, orders, refunds, tags
│   │   ├── (rider)/                Dispatch view
│   │   ├── api/
│   │   │   └── webhooks/flutterwave/route.ts
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   └── ui/                     Presentational only. No data access (see 4.1)
│   ├── features/                   One folder per feature
│   │   ├── auth/
│   │   ├── kitchen/
│   │   ├── pantry/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── dispatch/
│   │   ├── refunds/
│   │   ├── admin/
│   │   ├── ai-tagging/
│   │   ├── notifications/
│   │   └── privacy/
│   │       Each feature may contain:
│   │       ├── actions.ts          Server actions and route entry points
│   │       ├── service.ts          Business rules
│   │       ├── schemas.ts          Zod schemas
│   │       └── types.ts
│   ├── server/
│   │   ├── db/                     Prisma client and repositories (only place Prisma is used)
│   │   ├── payments/flutterwave/   Charge creation, verification, webhook signature check
│   │   ├── auth/                   Supabase Auth helpers and role checks
│   │   ├── rate-limit/             RateLimit table logic
│   │   ├── storage/                Private bucket, signed URLs, EXIF removal
│   │   ├── audit/                  AuditLog writer
│   │   └── jobs/                   Background workers and scheduled jobs
│   ├── lib/                        Pure shared helpers (money, dates, ids). No I/O.
│   └── config/                     Typed config read from environment variables
└── tests/
    ├── unit/                       Services and pure helpers (Vitest)
    ├── integration/                Repositories and transactions against a test database (Vitest)
    └── e2e/                        Full user flows (Playwright)
```

### 4.4 Naming

- Files and folders: `kebab-case`.
- React components: `PascalCase` names, in `.tsx` files.
- Functions and variables: `camelCase`.
- Types and interfaces: `PascalCase`. No `I` prefix.
- Constants: `SCREAMING_SNAKE_CASE`, only for true constants.
- Prisma models and enums keep the names in the locked schema.
- Test files are named after the requirement they cover, for example `fr-019-stock.test.ts`.

---

## 5. How the Code Should Look

The code must be clean, readable, modern, and built on an LTS runtime.

**Runtime and versions**

- Use the current Node.js LTS release. Pin it in `.nvmrc` and in `package.json` under `engines`.
- Use the current stable releases of Next.js, React, TypeScript, Prisma, and Tailwind that are in the locked stack. Do not pin to a pre-release version.
- Commit the lockfile. Never delete it to fix an install problem. Report the problem instead.

**TypeScript**

- `strict: true`. No `any`. If a type is truly unknown, use `unknown` and narrow it.
- No non-null assertions (`!`) unless a comment on the same line explains why the value cannot be null.
- Model every expected failure as a typed result, for example `{ ok: true, data } | { ok: false, error }`. Do not use exceptions for expected business failures such as "item out of stock".
- Prefer `type` for unions and object shapes. Prefer `interface` only when a shape must be extended.

**Functions and files**

- A function does one thing. Aim for under 40 lines. Split it when it grows.
- One exported component or service per file, where practical.
- Use named exports. Default exports only where Next.js requires them (pages, layouts, route handlers).
- Keep a file under about 300 lines. Split it by responsibility when it grows past that.

**Style and tooling**

- Run ESLint and Prettier on every change. Fix all warnings the rules flag. Do not add `eslint-disable` comments without a reason on the same line.
- No dead code. No commented-out code. No unused imports, variables, or parameters.
- No `console.log` in committed code. Use the logger in `src/server/` for server logs. Never log secrets, card data, full phone numbers, or claim photo paths.
- Use Tailwind utility classes. Do not write inline `style` props except for values that are truly dynamic.
- Meet WCAG 2.1 AA: keyboard reachable controls, labelled form fields, form errors announced to screen readers, contrast of at least 4.5:1, tap targets at least 44 by 44 pixels (PRD 7.4).

**Comments**

- Comment the reason for a decision, not what the code does. Name the requirement ID in the comment when a rule is not obvious, for example `// FR-019: derive status from quantity`.
- Mark every placeholder with `// PLACEHOLDER(Qn): <what it is>` (R49).

**Errors**

- Never swallow an error silently.
- Never show a raw error message or stack trace to a customer.
- Log the detail on the server. Return a short, plain message to the user.

**Testing**

- Every Must requirement gets at least one test. The test name includes the requirement ID.
- Money, stock, capacity, and refund rules get unit tests and integration tests against a real test database. Do not mock the database for those rules.
- Concurrency rules (R15) get a test that runs two competing requests.

---

## 6. What Counts as Done

A task is done only when every item below is true. Report the checklist at the end of every task, filled in.

**Build and quality gates (all must pass):**

- [ ] `npm install` completes with no errors.
- [ ] `npx prisma validate` passes.
- [ ] `npx prisma migrate dev` applies cleanly to a fresh database.
- [ ] `npx tsc --noEmit` passes with zero errors.
- [ ] `npm run lint` passes with zero errors.
- [ ] `npm run build` passes with zero errors.
- [ ] `npm run test` passes. All unit and integration tests run.
- [ ] No secrets are committed. `.env.example` lists names only.

**Requirement checklist (fill in for every task):**

- [ ] Requirement IDs covered by this task: `FR-___, FR-___`
- [ ] Each covered requirement has its acceptance criteria tested. Test names include the ID.
- [ ] No Phase 2 or Phase 3 item was built.
- [ ] Money is stored and calculated as integer kobo (R1).
- [ ] No client-supplied price, total, fee, or role is trusted (R2, R30).
- [ ] Every rule in Section 3 that the task touches is satisfied. List the rule IDs touched: `R___, R___`.
- [ ] No AI output changes a refund, claim status, or permission directly (R22, R24).
- [ ] Every admin action writes an AuditLog entry (R27).
- [ ] No new dependency was added outside the allowed list in Section 2, or the approval is recorded.
- [ ] Open placeholders are listed with their question number (Section 7).

**Report format at the end of every task:**

```
Task: <short name>
Requirement IDs: FR-___
Rules touched: R___
Build: pass / fail (paste any error)
Tests: <count> passed, <count> failed
Placeholders used: Qn, Qn
Open questions raised: Qn (or none)
Files changed: <list>
```

If any item above fails, the task is not done. Say so plainly. Do not mark it complete.

---

## 7. When You Are Unsure

**The rule is simple: stop and ask. Do not guess, and do not invent scope.**

**You must never:**

- Add a feature that the PRD does not list.
- Invent a business rule, price, zone, fee, limit, or policy.
- Build a Phase 2 or Phase 3 item because it seems useful.
- Replace a locked tool because another one seems better.
- Add a new dependency outside the allowed list (Section 2).
- Refactor code outside the task you were given.
- Write quick hacks, copy-pasted blocks, or nested conditionals to get past a problem. If a fix feels messy, stop and report it.

**Open decisions you must not make on your own:**

| Open question | What it blocks | What to do until it is answered |
|---|---|---|
| Q4: Target prices | Final menu and pantry prices | Use the placeholder values in the PRD, marked `PLACEHOLDER(Q4)`. |
| Q8: SMS provider | Live OTP and SMS sending | Build against Supabase Auth's configured provider. Do not choose one. |
| Q10: Flutterwave fee schedule | Margin reports only | Do not hard-code a fee. Read the rate from config. |
| Q11: LLM provider | AI tagging and refund assessment | Build the job and the schema. Put the provider behind an interface. Do not pick a provider. |
| Q12 and Q23: Refund policy rules | Refund claim windows, caps, and photo rules | Use A-32 (48 hours) and A-33 (4 photos, 5 MB) as placeholders, marked `PLACEHOLDER(Q23)`. |
| Q13: Delivery zones | Zone fees and windows | Read zones from the admin's DeliveryZone records. Do not hard-code them. |
| Q14: Cancellation cutoff | Same-day cancellation | Do not build cancellation rules beyond the PRD. Ask. |
| Q22: WET products in the Pantry | Whether a WET product can be sold in the Pantry at all | Build the routing rule (R11). Do not sell a WET product outside COOKED sub-orders. Ask before enabling any WET pantry item. |
| Q29 to Q36 (Membership Pass) | Pass price, drop rules, windows, rate and rounding, refund policy, terms, accounting, import shipping | Use the `PLACEHOLDER(...)` value from the addendum. Do not publish or sell a pass. |
| Q9 and Q16: Database region and data controller registration | Hosting and compliance setup | Do not choose a region. Ask. |
| A-28: Worker scheduler (Vercel Hobby cron runs once a day) | How often AI and hold-release jobs pick up work | Write the worker so it can run every minute. Do not pick a scheduler or change the Vercel plan. Ask. |

**How to ask:**

1. Stop the task. Do not write code for the unclear part.
2. Write one clear question. Name the PRD section or requirement ID.
3. Give two or three options with a short cost for each. Say which one you recommend, and why.
4. Keep working on any part of the task that is not blocked. Mark the blocked part clearly.
5. Record the question in `docs/decisions.md` with the date and the question number.

**Conflicts between this file and the PRD:**

- If the PRD and this file disagree on a rule, follow this file for the rule and report the conflict. Do not silently choose the easier option.
- If the PRD contradicts itself, stop and report it. Name both sections.

**Final reminder:** Features go into tasks. Rules go into this file. Do not let a feature request override a rule in Section 3.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
