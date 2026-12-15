# Database Schema Rules

Sources: PRD v0.3 Section 10, the refund models in Section 10 (v0.3), Sections 5.9 and 6.9. PRD v0.4 Membership Pass addendum Section 6 (FR-065 to FR-076, Phase 2 pilot only). AGENTS.md Section 2 and R1, R6, R10, R12 to R18, R27, R50 to R53.

The Prisma schema is the only definition of the database. It is locked to the PRD. Changes follow the rules below.

## MUST

DB-01. Change the database only through `prisma/schema.prisma` followed by `prisma migrate dev`. Commit the generated migration in the same change.

DB-02. Never rename or delete a model, field, enum value, or index that an applied migration has created.

DB-03. Never edit an applied migration file. To change it, add a new migration.

DB-04. Never run `prisma migrate reset`, `prisma db push`, or any destructive SQL against a shared or production database.

DB-05. Every money field is an `Int` in kobo, and its name ends with `Kobo` (AGENTS R1, A-13).

DB-06. Never add a capacity field to `DeliveryWindow`. Capacity lives in `DeliveryWindowCapacity` for each window and date (FR-011, FR-039, R14).

DB-07. `DeliveryWindowCapacity` has a unique constraint on `(windowId, date)`. Never create two rows for the same window and date.

DB-08. `Product.stockQuantity` changes only inside a database transaction (FR-019, R13).

DB-09. `DeliveryWindowCapacity.reserved` changes only inside a transaction or a conditional update (R14, R15).

DB-10. Order confirmation, stock decrement, capacity reservation, payment status, and refund creation each run in one transaction. If any step fails, all of them roll back.

DB-11. `Payment.orderId` is unique. One Payment exists per Order (R6).

DB-12. `WebhookEvent.eventId` is unique (R10).

DB-13. `Notification.idempotencyKey` is unique (FR-045).

DB-14. `RefundClaim` allows only one open claim per sub-order. Enforce this in the write path and test it (FR-055, R28).

DB-15. Orders, sub-orders, payments, refunds, claims, claim decisions, and audit rows are never hard-deleted by application code. Close them with a status field instead.

DB-16. `AuditLog` is append-only. Application code never updates or deletes an audit row (R27, FR-044).

DB-17. Dishes and products are unpublished, never deleted, once any cart item, sub-order item, or order refers to them (R18, FR-037).

DB-18. Cascade deletes are allowed only on child rows that have no meaning without their parent (for example `CartItem` under `Cart`, `ItemTag` under a dish). They are never allowed on orders, payments, refunds, claims, claim decisions, or audit rows.

DB-19. Each enum used in code is defined in the schema. Never store free text where the schema defines an enum.

DB-20. Every primary key is a UUID with `@db.Uuid` and `@default(uuid())`, as in the locked schema.

DB-21. Raw SQL appears only in migrations and in `src/server/db/` repositories. Each raw SQL statement has a comment naming the requirement ID it serves.

DB-22. A model, enum, or field that is not in PRD Section 10, 5.9, or 6.9 needs a logged decision in `docs/decisions.md` before it is added.

DB-23. Money-related rows store the unit price and line total at the time of sale (`unitPriceKobo`, `lineTotalKobo`). Later price changes never alter a confirmed order (PRD 8.4 rule 3).

DB-24. Snapshot fields are required before publish. `gbpPricePence`, `fxRateKoboPerGbp`, `fxRateDate`, and `importShippingKobo` must all be set before a product can be published (FR-071). Existing rows may keep null values until their first publish after migration. Add a check at the application layer and a test.

DB-25. Membership is additive and logged. The `MembershipPass` model and the fields listed in addendum Section 6 are added only after a logged decision under DB-22. Each change is an additive migration (DB-02). No existing model is renamed.

DB-26. One active pass per user. Enforce "one ACTIVE pass per user" with the application check (FR-076) inside a transaction that locks the user row. Add a test that two simultaneous purchases create only one pass.

DB-27. Vote uniqueness. `(userId, cycleId, dishId)` is unique on the vote table once the vote table is added. Add a test for a repeated vote. (The vote table is added only after the decision under DB-22.)

## GUIDE

G-01. Name indexes after the columns they cover.

G-02. Add an index when a query in a Must requirement filters or sorts on that column. Do not add speculative indexes.

G-03. Keep migration names short and descriptive, for example `add_claim_evidence_hashes`.

G-04. Review each migration's SQL before commit, even when Prisma generates it.