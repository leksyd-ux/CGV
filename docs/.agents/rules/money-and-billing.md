# Money and Billing Rules

Sources: PRD v0.3 Section 8 (business model and pricing rules), Section 7.2 (payments), Section 10 (money fields), FR-012, FR-024 to FR-028, FR-033, FR-042, FR-059; A-02 to A-06, A-10, A-13, A-29, A-31; Q4, Q10, Q19. PRD v0.4 Membership Pass addendum Sections 4 and 5 (FR-065 to FR-076, Phase 2 pilot only); Q29 to Q36. AGENTS.md R1 to R7, R12, R22, R26, R27, R44, R50 to R53.

## Units

1 naira = 100 kobo. Every stored amount is kobo.

| Rule | Naira | Kobo |
|---|---|---|
| Cooked minimum (one 1 kg bowl, default) | 4,500 | 450,000 |
| Pantry minimum (default) | 10,000 | 1,000,000 |
| Free delivery above | 25,000 | 2,500,000 |
| COD cap | 50,000 | 5,000,000 |
| Rounding step for 2 kg | 50 | 5,000 |

## MUST

MON-01. Store and calculate every amount as an integer in kobo. Never use a float, a decimal, or a string for money (R1).

MON-02. Money fields are `Int` and their names end with `Kobo` (DB-05).

MON-03. Convert kobo to naira only for display, through `src/lib/money.ts`. Never parse a displayed string back into a number used for money.

MON-04. The server computes every price, subtotal, fee, total, and refund amount. The client never sends them (R2).

MON-05. The 2 kg price equals the 1 kg price times 2, times 0.95, rounded to the nearest NGN 50 (5,000 kobo). When a value falls exactly halfway, round up. Store the computed result. Example: 450,000 kobo gives 855,000 kobo (NGN 8,550). This rounding rule is an interpretation of PRD 8.4 and is flagged for confirmation.

MON-06. The cooked minimum equals the price of one 1 kg bowl. The default is 450,000 kobo and the admin sets it. The server enforces it (FR-012, A-02, R4).

MON-07. The pantry minimum is 1,000,000 kobo by default and the admin sets it. The server enforces it. The final value depends on Q19 (PRD 8.4 rule 5, A-29).

MON-08. COD is offered only when every item in the checkout is in a COOKED sub-order. COD is blocked above 5,000,000 kobo (FR-025, R5, A-03).

MON-09. Free delivery applies when the combined order value is above 2,500,000 kobo. The server computes this (A-05).

MON-10. Each delivery fee comes from the `DeliveryZone` record for the customer's zone. Never accept a fee from the client (FR-027, R7).

MON-11. One Flutterwave charge per checkout, matched to one Order and one Payment (FR-024, R6).

MON-12. An order becomes CONFIRMED only when the server verifies the Flutterwave transaction reference and the amount paid equals the order total in kobo (FR-028, R8). If the amount differs, the order stays unconfirmed and the admin is alerted.

MON-13. A webhook that has already been processed does not charge, confirm, refund, or credit again. Repeat webhooks are no-ops (R10, SEC-12).

MON-14. Public ordering stays off until Q4 (prices) and Q10 (fee schedule) are answered. Placeholder prices marked `PLACEHOLDER(Q4)` are never shown to customers. This is a launch gate (DS-15).

MON-15. Flutterwave fee rates come from configuration, never from hard-coded values (Q10). Fees are an expense in margin reports (PRD 8.2 and 8.3).

MON-16. The total of all refunds on a Payment never exceeds the amount paid. The total of refunds on a sub-order never exceeds that sub-order's amount paid. The check is cumulative, not per refund. This is an interpretation of FR-042, flagged for confirmation.

MON-17. Every refund runs through one refund function. That function checks MON-16, calls Flutterwave, stores the Flutterwave refund ID, and writes an `AuditLog` entry (FR-042, R26, R27).

MON-18. A refund is created only from an admin decision (FR-059, R22). AI output alone never creates or approves a refund.

MON-19. Every refund stores a reason (FR-042).

MON-20. The rider records the cash collected for each COD delivery. The recorded amount must equal the COD order total (FR-033, R44). A mismatch flags the admin before the delivery can close.

MON-21. Order status and payment status change in one transaction. The system never leaves an order half-updated (DB-10).

MON-22. The total shown at checkout is the total charged, to the kobo (FR-026, DS-11).

MON-23. A price change applies to new carts and new orders only. A confirmed order keeps the prices it was sold at (PRD 8.4 rule 3, DB-23).

MON-24. Stock and capacity holds expire after 15 minutes if the payment is not confirmed. Expired holds release automatically (FR-028, R12, A-24).

MON-25. Price comes from the snapshot. Calculate a product's item cost from its GBP price in pence and its rate in kobo per pound, then round once at the final step using the rounding step set in Q31. Store the snapshot fields (FR-071). Never type a naira price by hand for a published product.

MON-26. Shown price is the same for every user. Free users and members pay the same price for the same product. The server applies no member discount to products. The receipt shows the item cost and the import shipping as separate lines.

MON-27. Pass purchase is a single charge. Buying a pass creates one Order with no sub-orders and one Payment. The pass is confirmed only after the same server-side check as FR-028 (reference and kobo amount match). No card detail or token is stored (R36).

MON-28. Free drop rules. A drop is free only when all of these are true: the user holds an ACTIVE pass, the basket meets the basket minimum (`PLACEHOLDER(Q29)`), and the monthly allowance is not used up. Otherwise the excess drop fee applies. The excess drop fee must be higher than the drop cost (₦600 today, A-31). A rule check runs whenever the fee config changes.

MON-29. One drop per address per window. Orders to the same address in the same window are merged into one drop. Only one delivery fee or allowance unit is used for the merged drop. The count is done in one transaction so two parallel orders cannot both use the last free drop (R15).

MON-30. No stacking, no rollover. A user has at most one ACTIVE pass at a time (FR-076). Unused drops and unused days are not carried into a later pass. Refunds follow FR-075 and the counsel-approved policy only. No refund is made by default.

MON-31. Revenue is recognised over the pass period. A pass is a liability until its period has passed. Record it that way (Q34). Do not book the full price as income at sale.

## GUIDE

G-01. Show the rounding steps in unit-economics reports, so margins can be checked by hand.

G-02. Keep configurable money values (minimums, caps, fee rates) together in `src/config/`, each with a comment that names its question or assumption number.

G-03. Round only at the final step. Never round in the middle of a calculation.

G-04. Record each import cost change with its date, so the 7-day price review in PRD 8.4 rule 2 can be checked.