# Rules Changes: Membership Pass (Phase 2 pilot)

Applies with PRD v0.4 Addendum (`PRD_v0.4_Addendum_Membership_Pass.md`). Each change is written as a direct order, like the other rule files. Nothing here is active until the owner approves the addendum.

---

## 1. AGENTS.md

### 1.1 Replace R47 (scope)

**Old:** "Build only the Phase 1 scope. Never build any of the following: ... Subscriptions or meal plans ..."

**New:**

> **R47. Build only the current phase.** Never build any item outside the current phase. Subscriptions, recurring billing, and weekly meal plans are out of scope for every phase in this plan. The one-time Membership Pass is allowed only in the Phase 2 pilot, and only under FR-065 to FR-076 of PRD v0.4. Every other item in the out-of-scope list stays out of scope.

### 1.2 Add R50 to R53

> **R50. Pass purchase is one payment.** A Membership Pass is bought with a single Flutterwave charge through the normal checkout. Never store a card, token, or mandate for a pass. Never create a recurring charge. (FR-065, R36, MON-27)

> **R51. Pass entitlement is server-side.** The server decides whether a user holds an ACTIVE pass and how many free drops remain. The client never sends pass status, drop count, or price tier. (FR-066, SEC-31)

> **R52. One price per product.** The server calculates one shown price for each product. Member and free-user prices are identical. Never add a member price field. (FR-068, MON-26)

> **R53. Pass economics stay inside the rules.** The excess drop fee must be above the last-mile cost per drop. A pass cannot grant unlimited free drops. (FR-069, MON-28)

### 1.3 Add to Section 2 (Locked Choices)

Add one row:

| Area | Locked choice | Notes |
|---|---|---|
| Membership | One-time Membership Pass only (Phase 2 pilot) | No recurring billing. No stored card or mandate. Any change needs a PRD change. |

### 1.4 Add to Section 7 (Open decisions)

| Open question | What it blocks | What to do until it is answered |
|---|---|---|
| Q29 to Q36 (Membership Pass) | Pass price, drop rules, windows, rate and rounding, refund policy, terms, accounting, import shipping | Use the `PLACEHOLDER(...)` value from the addendum. Do not publish or sell a pass. |

---

## 2. money-and-billing.md

Add these rules after MON-24.

**MON-25. Price comes from the snapshot.** Calculate a product's item cost from its GBP price in pence and its rate in kobo per pound, then round once at the final step using the rounding step set in Q31. Store the snapshot fields (FR-071). Never type a naira price by hand for a published product.

**MON-26. Shown price is the same for every user.** Free users and members pay the same price for the same product. The server applies no member discount to products. The receipt shows the item cost and the import shipping as separate lines.

**MON-27. Pass purchase is a single charge.** Buying a pass creates one Order with no sub-orders and one Payment. The pass is confirmed only after the same server-side check as FR-028 (reference and kobo amount match). No card detail or token is stored (R36).

**MON-28. Free drop rules.** A drop is free only when all of these are true: the user holds an ACTIVE pass, the basket meets the basket minimum (PLACEHOLDER), and the monthly allowance is not used up. Otherwise the excess drop fee applies. The excess drop fee must be higher than the drop cost (₦600 today, A-31). A rule check runs whenever the fee config changes.

**MON-29. One drop per address per window.** Orders to the same address in the same window are merged into one drop. Only one delivery fee or allowance unit is used for the merged drop. The count is done in one transaction so two parallel orders cannot both use the last free drop (R15).

**MON-30. No stacking, no rollover.** A user has at most one ACTIVE pass at a time (FR-076). Unused drops and unused days are not carried into a later pass. Refunds follow FR-075 and the counsel-approved policy only. No refund is made by default.

**MON-31. Revenue is recognised over the pass period.** A pass is a liability until its period has passed. Record it that way (Q34). Do not book the full price as income at sale.

---

## 3. security.md

Add these rules after SEC-30.

**SEC-31. Pass checks happen on the server.** Every use of a pass (free drop, early window, vote) checks the pass status and remaining allowance on the server, inside the same transaction as the action. A client cannot bypass the check by sending its own status.

**SEC-32. Expiry notices are service messages.** The notice that a pass is ending is a message about the customer's own purchase. It is sent without marketing consent and states that the pass will not renew automatically. Restock alerts and any other promotion need marketing consent (R39).

**SEC-33. Votes cannot change money or capacity.** A vote record stores the user ID, the cycle, and the dish. A vote never writes to price, stock, or capacity fields. One vote per user per cycle is enforced by a unique constraint on user and cycle. Votes need a verified phone once Q8 is answered.

---

## 4. database-schema.md

Add these rules after DB-23.

**DB-24. Snapshot fields are required before publish.** `gbpPricePence`, `fxRateKoboPerGbp`, `fxRateDate`, and `importShippingKobo` must all be set before a product can be published (FR-071). Existing rows may keep null values until their first publish after migration. Add a check at the application layer and a test.

**DB-25. Membership is additive and logged.** The `MembershipPass` model and the fields listed in addendum Section 6 are added only after a logged decision under DB-22. Each change is an additive migration (DB-02). No existing model is renamed.

**DB-26. One active pass per user.** Enforce "one ACTIVE pass per user" with the application check (FR-076) inside a transaction that locks the user row. Add a test that two simultaneous purchases create only one pass.

**DB-27. Vote uniqueness.** `(userId, cycleId, dishId)` is unique on the vote table once the vote table is added. Add a test for a repeated vote. (Vote table is added only after the decision under DB-22.)

---

## 5. design-system-rule.md

Add these rules after DS-30.

**DS-31. Show identical prices.** A price component must not show a member label, a discount tag, or a strike-through price for members. Free users and members see the same number.

**DS-32. "Available from" wording.** Before a member window closes, show free users "Available from [date and time]". Use the same wording on every screen. Never hide the item.

**DS-33. No pressure tactics.** Do not show countdown timers that reset, fake scarcity such as "only 2 left" unless stock is real, or invented vote counts. Pass purchase has one clear button and one clear price. Cancel and "does not renew" text must be visible on the pass page.

---

## 6. skills

**checkout-flow:** Add a branch for pass purchase. The branch creates one Order with no sub-orders and one Payment, uses the same server-side verification as step 12, and skips the delivery-window steps.

**flutterwave-payments-and-refunds:** Add a note that pass refunds use the refund function and the counsel-approved policy only (MON-30, FR-075). Do not add any payment-plan or recurring code path.

**admin-data-change:** Add the snapshot fields to the publish gate. A product with a null snapshot cannot be published (DB-24).

---

## 7. Test Requirements

Each rule above needs a test before its feature ships. Minimum set:

- Pass purchase creates one Order, one Payment, and one MembershipPass only after the amount check.
- A pass purchase with a wrong kobo amount is rejected and creates no pass.
- A second pass purchase while one is ACTIVE is rejected, including under two simultaneous requests.
- Free drop is refused when the basket is below the minimum, when the allowance is used, or when the pass has expired.
- Two orders to the same address in the same window share one drop.
- A product cannot be published with a null snapshot field.
- Member and free-user prices match for every product.
- A repeated vote in the same cycle is rejected.
- An expiry notice is sent without marketing consent and contains the "does not renew" statement.
