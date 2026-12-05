---
name: concurrency-safe-stock-and-capacity
description: Use for any code that changes stockQuantity, reserved capacity, or the status of a job row. Trigger words: stock, stockQuantity, reserved, capacity, decrement, lock, race condition, concurrent, last unit, claim job, FOR UPDATE, conditional update, transaction. Load before writing any update to stock, capacity, or a job status.
---

# Concurrency-Safe Stock and Capacity

This skill teaches how to stop two requests from both taking the last unit or the last slot, and how to claim a job once. The laws live in AGENTS.md (R13 to R16), database-schema.md (DB-08, DB-09, DB-10, DB-21), coding-standards.md (CS-10, CS-11), and PRD FR-011, FR-019, FR-028, FR-039.

## Steps

1. Name the shared resource. Write down the field: `Product.stockQuantity`, `DeliveryWindowCapacity.reserved`, or `AiJob.status`.
2. Choose the method. Use a conditional update for a single counter (step 3). Use a row lock inside a transaction when the rule needs a read first (step 4).
3. Conditional update for stock. Write the change so the database checks the condition and changes the row only when the condition holds. Read the count of affected rows.
4. Row lock when a read is needed. Lock the row with `SELECT ... FOR UPDATE` inside a transaction. Use raw SQL only in `src/server/db/`, with a comment that names the FR ID (DB-21).
5. Check the affected count. If it is zero, return a typed error such as "out of stock" or "window full" (CS-04). Never assume the write succeeded.
6. Derive the status from the quantity. Set OUT_OF_STOCK at 0, LOW_STOCK at or below `lowStockThreshold`, IN_STOCK otherwise (FR-019, R13). Compute it in the same transaction.
7. Release on expiry. When a hold expires, add the reserved quantity back in one transaction, together with the order status change (DB-10, MON-24).
8. Claim a job once. Move the row from PENDING to RUNNING with a conditional update. Only the caller whose update affected one row owns the job (AIP-12, background-jobs skill).
9. Write the two-request test. Start two requests at the same time for the last unit or the last slot. Assert exactly one succeeds and the stock never goes below zero (CS-11, R15).

## Code skeleton

```ts
// Conditional update: one winner for the last unit (FR-019, R13)
export async function decrementStock(tx: Prisma.TransactionClient, productId: string, qty: number) {
  const res = await tx.product.updateMany({
    where: { id: productId, stockQuantity: { gte: qty } },
    data: { stockQuantity: { decrement: qty } },
  });
  if (res.count !== 1) return { ok: false as const, error: "This item is out of stock." };
  return { ok: true as const };
}
```

```ts
// Job claim: only one worker wins (AIP-12)
const claimed = await db.aiJob.updateMany({
  where: { id: jobId, status: "PENDING" },
  data: { status: "RUNNING", attempts: { increment: 1 } },
});
if (claimed.count !== 1) return; // another worker owns it
```

## Traps

- Reading the stock, then writing it back, with no lock or condition. Two requests both see one unit and both succeed.
- Checking the affected count and ignoring a zero.
- Decrementing stock on PENDING_PAYMENT instead of on confirmation (R13).
- Letting `stockQuantity` go below zero.
- Keeping capacity as one number on the window instead of per date (R14).
- Claiming a job with a read followed by a write, so two workers both start it.
- Testing with one request only. The race never shows up in a single request.

## Verify before done

- [ ] Every stock or capacity write is inside a transaction (DB-08, DB-09).
- [ ] Every write checks the affected count.
- [ ] Stock status is derived from the quantity, not stored as a separate guess.
- [ ] Expired holds release the reserved amount.
- [ ] No raw SQL outside `src/server/db/`.

Tests to write: a two-request test on the last unit that expects one success and one typed error, a two-request test on the last capacity slot, a test that stock never goes negative, and a test that two workers cannot both claim one job.