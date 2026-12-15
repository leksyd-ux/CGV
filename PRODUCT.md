# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Households in Lagos, Nigeria, across three equally-first-class personas:

- **Adaeze, the working parent.** Mid-level professional and parent of two in Surulere, commuting to Victoria Island. Wants healthy family dinners without cooking every night and packaged goods without visiting several shops. Orders on her phone during the commute, usually 2 kg bowls plus pantry items in one order; pays by card or bank transfer.
- **Tunde, the single professional.** Software developer living alone in Yaba. Wants reliable, healthy bowls for lunch and dinner and a few imported snacks at home. Orders at or above the cooked minimum, pays by card, expects clear status updates.
- **Mrs. Okonkwo, the household purchaser.** Homemaker managing the food budget for a household of six in Ikeja. Buys packaged staples in bulk and orders cooked food for family events; pays by bank transfer, uses cash on delivery for cooked-only orders, checks order details before confirming.

The job across all three: feed the household healthier, more convenient food and buy trusted packaged goods, without the time, cost, and trust problems of cooking, roadside vendors, and multi-shop supermarket trips.

## Product Purpose

One responsive web app serving two household services:

- **Kitchen** — healthy, homemade cooked food in admin-defined bowl portions, delivered by in-house riders within a fixed delivery window per order.
- **Pantry** — a curated catalog of foreign and trusted local packaged products and snacks, each classified DRY (raw packaged) or WET (cooked, finished).

Customers sign up and sign in with email and password (Supabase Auth, no SSO), verify a Nigerian (+234) phone number by OTP before completing a purchase, and pay through Flutterwave (card, bank transfer, USSD, bank account, or cash on delivery for cooked-only orders). Admins manage the menu, catalog, delivery windows, dispatch, refunds, and audit.

Success (PRD goals): cooked bowls delivered in-window for 90%+ of paid orders; 30%+ repeat customers within 14 days; pantry sub-orders at 25%+ of all sub-orders; and a working, tested MVP that passes all Must requirements end to end.

## Positioning

One household order that combines freshly cooked homemade bowls and a curated DRY pantry catalog, paid once and delivered by the company's own in-house riders within a fixed window. Neither a roadside vendor nor a supermarket offers both services under one trusted, curated, scheduled order — and this is a single kitchen, not a marketplace.

## Operating Context

- **City and coverage:** Lagos only at launch, mainland and island, via admin-defined delivery zones (farther zones cost more). No hard-coded zones.
- **Delivery schedule:** Monday, Thursday, and Saturday deliveries, with a customer-chosen 2-hour slot. Orders Monday–Wednesday before 12:00 deliver Thursday; after Wednesday 12:00 to Friday 12:00 deliver Saturday; after Friday 12:00 to Sunday 12:00 deliver Monday.
- **Riders:** in-house team, 2–3 at launch, each holding at most 8 active deliveries.
- **Devices:** mobile-first ordering on a phone; responsive web on desktop. No native app.
- **Payments:** one Flutterwave charge per checkout attached to the Order; COD only when every item is cooked and the total is at or below NGN 50,000.
- **Operations:** the owner is the only ADMIN; staff act as supervisors/workers for catalog and operations. Admin work covers menu/catalog CRUD, delivery windows and capacity, dispatch, refund/claim review, tag approval, and audit.
- **Holds:** checkout creates a PENDING_PAYMENT order that holds stock and window capacity for 15 minutes; a scheduled job releases expired holds.

## Capabilities and Constraints

**Confirmed functionality:** email/password auth with phone OTP deferred to checkout; up to 5 delivery addresses per user; one persistent cart (30-day lifetime) mixing cooked and pantry items; checkout that splits an order into COOKED and PANTRY sub-orders under one Order; zone-based delivery fees with free delivery above NGN 25,000; a cooked minimum equal to one bowl; DRY/WET classification with WET restricted to COOKED sub-orders; stock quantity with derived status; per-window, per-date capacity; dietary/allergen tags limited to vegetarian, vegan, contains nuts, contains gluten, contains dairy, contains egg; refund claims with AI-assisted evidence and human decision; append-only audit log; private claim-photo storage.

**Hard constraints:**

- All money stored and calculated as integer kobo (`Int`); naira only at display time.
- The server computes every price, total, fee, minimum, role, stock, and capacity — never the client.
- One Flutterwave charge per checkout; an order is paid only after server-side verification of the transaction reference and amount; signed, idempotent webhooks.
- Stock decrements only on confirmation; concurrency-safe (last unit / last slot cannot be double-taken).
- Portfolio pricing: admin-defined bowl portions priced at dish upload (litre topperware sizes); legacy 1 kg/2 kg fields retained for older records.
- AI never blocks saving, only suggests tags (admin approves; only `ApprovedTag` values reach customers), treats customer text as data, receives no unnecessary personal data, and never decides a refund.
- No nutrient-content claims (no "low sodium", "high protein", etc.); dietary/allergen tags only.
- Scope is Phase 1 Must requirements; subscriptions/recurring billing are out of scope.

**Explicitly undecided (do not invent):**

- **Free vs paid tier timing.** The owner wants a free and a paid tier; the PRD limits paid membership to the Phase 2 Membership Pass pilot. No paid tier is exposed in Phase 1 until the PRD/addendum is approved.
- **Demo catalog data.** Three dishes and six DRY pantry products are approved as marked placeholders only; real prices, images, and sourcing notes are `PLACEHOLDER(Q4)` until confirmed. Pantry stays DRY-only (no WET pantry items).

Also still open per the PRD/AGENTS open questions: SMS provider for OTP (Q8), LLM provider for AI jobs (Q11), delivery-zone fees (Q13), and Flutterwave fee schedule (Q10); these are read from config, never hard-coded.

## Brand Commitments

- **Product name:** K&P (Kitchen & Pantry) in customer-facing copy. The registered company is **Current Grace Ventures (CGV)** and stays the legal/company name.
- **Logo:** K&P text wordmark with a "Kitchen & Pantry" subtitle.
- **Palette:** the owner-approved beige + yellow token palette in `src/config/design-tokens.css` (DS-03) is a binding constraint — do not change it to satisfy a style detector.
- **Type:** Fraunces and Nunito Sans from the token file (SF Pro is proprietary; the Apple-style feel comes from spacing, hierarchy, and restraint, not the typeface).
- **Voice:** warm, plain, trustworthy household language; no fabricated social proof (the placeholder testimonials section was deliberately removed).

## Evidence on Hand

- Approved but unresolved demo catalog placeholders: three dishes and six DRY pantry products (`PLACEHOLDER(Q4)` prices/images/sourcing).
- Design system: `src/config/design-tokens.css`, `src/config/design-tokens.json`, `tailwind.config.ts`, mapped role tokens.
- Governing docs: `docs/PRD_v0.3_Household_Food_Pantry_App.md`, `docs/PRD_v0.4_Addendum_Membership_Pass.md`, `AGENTS.md`, `docs/decisions.md`, `docs/ui-build.md`.
- **Absences to respect:** no real customer testimonials (removed, not replaceable until real and consenting); no customer interviews conducted yet (assumptions stay marked as placeholders); no approved launch prices; no dish images (the Dish model has no image field).

## Product Principles

1. **One household order, split cleanly.** Cooked and pantry items ride together under one payment and one delivery relationship, with each sub-order keeping its own window, date, and status.
2. **Trust through curation and consistency.** A single kitchen and a deliberately curated catalog, not a marketplace — healthier homemade food and vetted packaged goods over unpredictable vendors.
3. **The server owns the truth.** Money, stock, capacity, fees, roles, and refunds are server-authoritative; the client never sets a price, total, fee, or role.
4. **Humans decide, AI assists.** AI may suggest tags and assess evidence, but only admins approve tags and decide refunds; AI output never changes a claim, amount, or permission.
5. **Never fabricate, never overclaim.** No invented prices, testimonials, or numbers; dietary/allergen tags only; placeholder data stays visibly marked until confirmed.

## Accessibility & Inclusion

Responsive, mobile-first web meeting WCAG 2.1 AA: keyboard-reachable controls with visible focus, labelled fields with announced errors, text contrast of at least 4.5:1, tap targets of at least 44×44 px, rem-based text that respects larger text settings, and motion that honors `prefers-reduced-motion`. Role-gated customer, admin, and rider routes are enforced on the server.
