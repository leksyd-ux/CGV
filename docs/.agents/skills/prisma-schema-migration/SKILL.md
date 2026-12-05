---
name: prisma-schema-migration
description: Use for any edit to prisma/schema.prisma or any new migration. Trigger words: schema, prisma, migration, model, field, enum, index, unique, migrate dev, db push, add column, add model. Load before editing the schema and again before committing it.
---

# Prisma Schema Migration

This skill teaches the safe sequence for changing the database. The laws live in database-schema.md (DB-01 to DB-23), git-conventions.md (GIT-06, GIT-08), and AGENTS.md Section 2 (the schema is locked).

## Steps

1. Confirm the change traces to the PRD. The change must match PRD v0.3 Section 10, Section 5.9, or Section 6.9 (DB-22). If it does not, stop and ask (AGENTS 7).
2. Check the change is additive. Adding a field, index, or model is allowed. Renaming or deleting one is not (DB-02). If a rename seems needed, stop and ask.
3. Edit `prisma/schema.prisma`. Use the enum and field types from the locked schema. Money fields are `Int` with the `Kobo` suffix (DB-05).
4. Add the constraints the rules require. Check for `@unique` on `Payment.orderId` (DB-11), `WebhookEvent.eventId` (DB-12), `Notification.idempotencyKey` (DB-13), and `DeliveryWindowCapacity` on `(windowId, date)` (DB-07).
5. Run `npx prisma validate`. Fix every error before migrating.
6. Run `npx prisma migrate dev --name <short_snake_name>`. Use a name that says what changed, for example `add_claim_evidence_hashes` (G-03).
7. Open the generated SQL file in `prisma/migrations/`. Read every statement. Check that no statement drops a table, a column, or a constraint that data depends on (DB-02, G-04).
8. Test on a fresh database. Create a local database with no data. Run all migrations from the first one. Confirm they apply with no errors (AGENTS 6).
9. Run the integration tests against that database (CS-10).
10. Log any new model, enum, or field outside the PRD in `docs/decisions.md` before committing (DB-22).
11. Commit the schema file and the migration folder together (GIT-06). Do not edit the migration after it is committed (DB-03, GIT-08).

## Code skeleton

```prisma
// prisma/schema.prisma (additive change, FR-058 claim decisions)
model ClaimDecision {
  id         String        @id @default(uuid()) @db.Uuid
  claimId    String        @db.Uuid
  adminId    String        @db.Uuid
  decision   AdminDecision
  amountKobo Int?
  reason     String        @db.VarChar(500)
  refundId   String?       @unique @db.Uuid
  createdAt  DateTime      @default(now())

  claim      RefundClaim   @relation(fields: [claimId], references: [id])
  admin      User          @relation(fields: [adminId], references: [id])
}
```

```bash
npx prisma validate
npx prisma migrate dev --name add_claim_decisions
```

## Traps

- Editing an applied migration file (DB-03).
- Using `prisma db push` on any shared database (DB-04).
- Running `prisma migrate reset` on a shared or production database (DB-04).
- Adding `capacity` to `DeliveryWindow` (DB-06).
- Using `Float` for money (DB-05).
- Adding cascade deletes to orders, payments, refunds, claims, or audit rows (DB-18).
- Committing the schema without its migration, or the migration without the schema (GIT-06).
- Adding a model, enum, or field that the PRD does not list, without a log entry (DB-22).

## Verify before done

- [ ] `npx prisma validate` passes.
- [ ] The migration applies to a fresh database with no errors.
- [ ] The generated SQL has no drops and no renames.
- [ ] Money fields are `Int` and end in `Kobo`.
- [ ] Required unique constraints exist (DB-07, DB-11, DB-12, DB-13).
- [ ] Any new model or field is logged in `docs/decisions.md`.
- [ ] The schema and migration are in the same commit.

Tests to write: an integration test that inserts two rows with the same unique key and expects a failure, and a test that writes a money value and reads it back as an integer.