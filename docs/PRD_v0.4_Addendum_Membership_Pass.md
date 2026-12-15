# PRD v0.4 Addendum: Membership Pass

**Status:** Draft for owner approval. Applies to PRD v0.3.
**Build phase:** Phase 2 pilot (Growth). Nothing in this addendum is built during Phase 0 or Phase 1.
**Placeholders:** Every value marked `PLACEHOLDER(...)` is an owner decision. No placeholder goes live until the owner fills it in and counsel signs off the pass terms.

---

## 1. Changes to Existing PRD Text

These replace the matching text in PRD v0.3. Everything else in v0.3 stays as written.

| Location | v0.3 text | v0.4 text |
|---|---|---|
| Non-goal 8 | "No subscriptions or meal plans. Orders are one-time." | "No recurring subscriptions and no weekly meal plans. A Membership Pass is a one-time prepaid purchase for a fixed period (Phase 2 pilot only, see Section 2)." |
| R47 (AGENTS.md) | Subscriptions listed as out of scope | Subscriptions remain out of scope. The Membership Pass is allowed in Phase 2 only, under FR-065 to FR-076. |
| 8.1 Revenue streams | Cooked margin, pantry margin, delivery fees | Adds: Membership Pass revenue, recognised over the pass period. |
| 8.4 Pricing rules | Rules 1 to 8 | Adds rules 9 to 12 (Section 4 of this addendum). |
| 13 Phase 2 scope | Should items, price alerts, nutrient claims, reporting | Adds the Membership Pass pilot (Section 10). |

---

## 2. The Pass in One Paragraph

Customers can buy a Membership Pass for a fixed period, paid once through the normal checkout. The pass gives the holder an early window on new and restocked products, a fixed allowance of free delivery drops each period, and an advisory vote on the next kitchen dish. Free users keep the full Core menu and every product at the same price. They see rotating items after the member window closes. Nothing is removed from the free tier. There is no recurring charge and no card is stored. A pass that runs out is not renewed automatically. The customer buys again.

---

## 3. Confirmed Decisions

These are the decisions confirmed by the owner. Each one binds the build.

| ID | Decision |
|---|---|
| D-P1 | The pass is one-time and prepaid. No stored cards. No recurring charges. |
| D-P2 | Free users keep the full Core menu and every product at normal price. Members get early access, not exclusive access. No member pays more than a free user for the same item. |
| D-P3 | Delivery abuse is controlled by a monthly allowance of free drops, a basket minimum for a free drop, and an excess drop fee. Import shipping and last-mile delivery stay as separate costs in the data. |
| D-P4 | Voting is advisory in the first stage. It cannot change prices or override kitchen capacity. |
| D-P5 | A pass is not refunded by default. Unused time is not refunded. Refund rules go to counsel. |
| D-P6 | Price snapshots are mandatory. Each product stores its GBP price, exchange rate, and rate date. |
| D-P7 | Nothing goes live until the owner fills the placeholders and counsel reviews the pass terms. |

---

## 4. Pricing Model

### 4.1 Product price stack

A pantry product's shown price is built from two parts, both stored:

- **Item cost in naira.** Calculated from the GBP price and the exchange rate snapshot.
- **Import shipping per unit.** A fixed naira amount per unit, stored separately.

Example (illustrative only; the rate is a placeholder): a tub of tomato puree at GBP 2.00, with a rate of PLACEHOLDER(rate) naira per pound, gives an item cost of 4,000 naira. Import shipping of 500 naira per unit gives a shown price of 4,500 naira.

The shown price is the same for free users and members. The receipt shows the item cost and the import shipping as two lines. Whether import shipping is pass-through or margin is an open question (Q36).

### 4.2 Rounding

- Item cost = GBP price in pence multiplied by the rate in kobo per pound, rounded to the nearest PLACEHOLDER(rounding step) kobo. The rounding step is an owner decision (Q31).
- Rounding happens once, at the final step.

### 4.3 Price snapshots and repricing

- Each product stores: GBP price in pence, rate in kobo per pound, and the rate date.
- Repricing runs when the owner changes the rate, or when the rate moves by more than PLACEHOLDER(repricing threshold) percent since the last snapshot. A review also runs at least every 7 days (PRD 8.4 rule 2).
- A confirmed order keeps the prices it was sold at (DB-23).

### 4.4 Member pricing parity

- Member and free-user prices are the same. There is no member price field. The server calculates one price per product.
- A test checks parity for every product on every publish.

### 4.5 Pass economics rule

The excess drop fee must be higher than the last-mile cost per drop (₦600 today, A-31). Without this, each extra drop loses money.

Worked example with placeholders (not a forecast):

- Pass fee: ₦PLACEHOLDER(pass price) per month.
- Included free drops: PLACEHOLDER(allowance) per period.
- Excess drop fee: ₦PLACEHOLDER(excess fee), must exceed ₦600.
- Basket minimum for a free drop: ₦PLACEHOLDER(basket minimum).

---

## 5. Functional Requirements

**Priority key:** Must = required for the pilot. Should = required before the pilot exits. Could = after the pilot.

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-065 | The customer buys a Membership Pass through the normal checkout as a one-time payment. | Must | One Flutterwave charge (R6). The pass is created only after server-side verification of reference and amount (FR-028 rule). No card is stored. Period start is set at confirmation. |
| FR-066 | The server derives pass status from the period dates. | Must | Statuses: ACTIVE, EXPIRED. Entitlement is checked on the server for every use. The client never sets status. |
| FR-067 | A product or dish can open to members before the public. | Must | Each item can have a member window start time. Before that time, free users see "Available from [date]". Members can order. Window length is PLACEHOLDER(window hours). |
| FR-068 | Member and free-user prices are identical. | Must | One price per product, calculated on the server. A test checks parity on publish. |
| FR-069 | A pass includes a monthly allowance of free drops. | Must | Allowance is PLACEHOLDER(allowance). A drop is free only when the basket meets PLACEHOLDER(basket minimum) and the allowance is not used up. Otherwise the excess drop fee applies. |
| FR-070 | Orders to the same address in the same delivery window share one drop. | Must | Only one drop is charged or counted against the allowance. The receipt shows the shared drop. |
| FR-071 | Each product stores a GBP price, rate, rate date, and import shipping per unit. | Must | Publishing fails without all four values. The receipt shows the item cost and import shipping as separate lines. |
| FR-072 | Members can cast one advisory vote per cycle on the next kitchen dish. | Should | One vote per user per cycle. Counts are shown. Votes cannot change prices or capacity. Blocked until Q8 (verified phone) is answered. |
| FR-073 | Members can opt in to restock alerts. | Could | Sent only with marketing consent (R39). Unsubscribe in one tap. |
| FR-074 | The system reminds the holder before the pass ends. | Must | A service message about the customer's own pass. It is not marketing. Sent PLACEHOLDER(reminder days) days before the end. It states that the pass will not renew automatically. |
| FR-075 | A pass is not refunded by default. | Must | Refunds go only through FR-042 under the counsel-approved policy (Q32). The customer sees the policy at purchase. |
| FR-076 | A user has at most one active pass. Passes do not stack or roll over. | Must | Purchase is blocked while a pass is ACTIVE. Unused time is not carried forward. |

**Out of Phase 2 scope:** annual pass (Phase 3), weekly menu scheduling (Phase 3, large feature), automatic renewal (not planned).

---

## 6. Data Model Additions

All additions are additive. No existing field is renamed or removed (DB-02). Each addition is logged under DB-22 before the migration is written.

```prisma
enum PassPeriod {
  MONTHLY
}

enum PassStatus {
  ACTIVE
  EXPIRED
}

model MembershipPass {
  id                String     @id @default(uuid()) @db.Uuid
  userId            String     @db.Uuid
  orderId           String     @unique @db.Uuid   // the one-time Order that paid for the pass (R6)
  period            PassPeriod
  status            PassStatus @default(ACTIVE)
  startsAt          DateTime
  endsAt            DateTime
  pricePaidKobo     Int
  freeDropsIncluded Int
  freeDropsUsed     Int        @default(0)
  createdAt         DateTime   @default(now())

  user              User       @relation(fields: [userId], references: [id])
  order             Order      @relation(fields: [orderId], references: [id])

  @@index([userId, status])
}
```

Additions to existing models (all additive):

```prisma
// Product (additive)
gbpPricePence       Int?
fxRateKoboPerGbp    Int?
fxRateDate          DateTime?
importShippingKobo  Int?
memberWindowStartsAt DateTime?

// Dish (additive)
memberWindowStartsAt DateTime?

// Order (additive)
passDropApplied     Boolean @default(false)
```

Notes:

- `Product.priceKobo` stays as the final shown price. It is derived from the snapshot fields at publish, not typed in by hand.
- Nullable snapshot fields are allowed for existing rows only until the first publish after migration. A published product must have all four snapshot fields set (FR-071).
- The pass is linked to an Order with no sub-orders. No new order type is added.

---

## 7. Metrics Additions

| # | KPI | Target | Window |
|---|---|---|---|
| K10 | Orders per month: members versus non-members, same cohort period | Members at least PLACEHOLDER(lift) percent higher | Monthly |
| K11 | Pass rebuy rate: holders who buy a new pass within 14 days of expiry | PLACEHOLDER(target) | Monthly cohort |
| K12 | Excess drop fee revenue versus drop cost | Excess fees above ₦600 per drop | Monthly |

K10 is the test of whether the pass works. If members do not order more often, the pass is not worth keeping, whatever the revenue.

---

## 8. Placeholders Register

| Placeholder | Owner question | Blocks |
|---|---|---|
| PLACEHOLDER(pass price) | Q29 | Purchase flow |
| PLACEHOLDER(window hours) | Q30 | Member windows |
| PLACEHOLDER(rate) and PLACEHOLDER(rounding step) | Q31 | Product publish |
| PLACEHOLDER(repricing threshold) | Q31 | Repricing job |
| PLACEHOLDER(allowance), PLACEHOLDER(basket minimum), PLACEHOLDER(excess fee) | Q29 | Drop rules |
| PLACEHOLDER(reminder days) | Q33 | Expiry reminder |
| PLACEHOLDER(lift), PLACEHOLDER(target) | Owner, after pilot baseline | Metrics targets only |

---

## 9. Open Questions

| # | Question | Who answers | By when |
|---|---|---|---|
| Q29 | Pass price, included drops, excess drop fee, and basket minimum for a free drop. | Product owner | Before Phase 2 starts |
| Q30 | Member window length for new products and the weekly kitchen menu. | Product owner | Before Phase 2 starts |
| Q31 | Exchange rate source, rounding step, and repricing threshold. | Product owner and accountant | Before Phase 2 starts |
| Q32 | Refund policy for passes, including what happens on a failed or disputed purchase. | Product owner and counsel | Before Phase 2 starts |
| Q33 | Pass terms, including the expiry notice and the "does not renew" statement. | Counsel | Before any pass is sold |
| Q34 | Revenue recognition for prepaid passes. | Accountant | Before Phase 2 exit |
| Q35 | Whether members get a lower import-shipping rate. | Product owner | Before Phase 2 starts |
| Q36 | Whether import shipping is pass-through or margin. | Product owner and accountant | Before Phase 2 starts |
| Q8 (existing) | SMS provider for verified phone numbers. Needed before voting ships. | Product owner | Before FR-072 |

---

## 10. Roadmap Placement

**Phase 2 pilot scope:**

- FR-065 to FR-071 and FR-074 to FR-076 (Must).
- FR-072 (Should) only after Q8 is answered.
- FR-073 (Could) only after the pilot exits.
- Pilot runs with the monthly pass only.

**Exit criteria for the pilot:**

- At least PLACEHOLDER(pilot size) passes sold.
- K10 measured over at least two full monthly cycles.
- K12 shows excess fees above the drop cost for every month.
- Counsel signed off the terms (Q33).
- The owner decides whether to continue, change, or stop the pass.

**Phase 3 (only if the pilot succeeds):** annual pass, weekly menu scheduling, and restock alerts at scale.

---

## 11. Risks Added

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Members order more but the drop cost exceeds the pass price | Medium | High | Monthly allowance (FR-069), basket minimum, excess fee above ₦600 (4.5), K12 check each month |
| Shown price looks unfair when the rate moves | High | High | Rate snapshot per product (FR-071), repricing trigger (4.3), receipt shows both lines |
| Customers think the pass renews automatically | Medium | High | Clear "does not renew" statement (FR-074, Q33), no stored card, no auto charge |
| Free users feel punished | Medium | Medium | Core menu always open (D-P2), "Available from" dates, nothing removed |
| Voting is gamed by multiple accounts | Medium | Low | One vote per user (FR-072), verified phone once Q8 is answered |
| Prepaid passes are mis-recorded as income | Medium | Medium | Liability record and monthly recognition (Q34) |
| Import shipping is not recovered | Medium | Medium | Per-unit import shipping stored (FR-071), owner decision Q36 |

---

## 12. Assumptions Added

| ID | Assumption | Reason |
|---|---|---|
| A-39 | Import shipping is a fixed naira amount per unit | Matches the current pricing example. Confirm with Q36. |
| A-40 | A monthly pass period is enough for the pilot | Shortest period that gives the monthly check (K10). |
| A-41 | Pass purchase uses the existing single-charge checkout | Avoids stored cards and new payment paths (D-P1). |
| A-42 | Member windows are a release time only, not separate stock | Keeps stock holds and capacity rules unchanged (R12, R13). |

---

## 13. Traceability

| Decision | Requirement | Rule |
|---|---|---|
| D-P1 | FR-065 | R6, R36, MON-27 |
| D-P2 | FR-067, FR-068 | MON-26, DS-31 |
| D-P3 | FR-069, FR-070 | MON-28, MON-29 |
| D-P4 | FR-072 | SEC-33 |
| D-P5 | FR-075 | MON-30 |
| D-P6 | FR-071 | MON-25, DB-24 |
| D-P7 | Section 8 and 9 | Placeholder gate (CS-20) |
