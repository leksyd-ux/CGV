---
name: admin-data-change
description: Use for any admin action that creates, edits, publishes, unpublishes, or deletes data, including stock, capacity, tags, roles, products, dishes, windows, and refund decisions. Trigger words: admin, publish, unpublish, edit, approve, role, capacity, stock, tag approval, audit log, refund decision, admin screen, admin action. Load when building or changing any admin screen or action.
---

# Admin Data Change

This skill teaches the order for every admin write. The laws live in AGENTS.md (R18, R22, R27, R30, R31), database-schema.md (DB-15 to DB-18, DB-24), security.md (SEC-03 to SEC-05, SEC-23), and PRD Section 5.6. The snapshot gate applies only to Phase 2 under FR-071.

## Steps

1. Check the role first. Require `ADMIN` or `SUPER_ADMIN` on the server (R30, CS-18). For a role change, require `SUPER_ADMIN` (R31, SEC-05).
2. Validate the input. Parse the body with Zod before any other logic (SEC-24, CS-19). Never accept a price, total, role, or ID the client has not been allowed to set (R2).
3. Load the before state. Read the current record. Keep it for the audit entry.
4. Check the publish gates. Apply the rules for the record type:
   - Product: classification is set (FR-038). A WET product also needs `shelfLifeNote` (R11, FR-017). A tag approval records admin ID and time (FR-040).
   - Capacity: the value is a whole number (FR-039).
   - Dish or product with a price still marked `PLACEHOLDER(Qn)`: do not publish (MON-14, DS-20).
   - Product snapshot fields (`gbpPricePence`, `fxRateKoboPerGbp`, `fxRateDate`, `importShippingKobo`): do not publish with any null value (DB-24, FR-071, Phase 2 only).
5. Run one transaction. Inside it, change the record and write the audit entry together (R27, DB-10, FR-044). If either write fails, both roll back.
6. Unpublish instead of delete. If the record is referenced by any cart, sub-order, or order, set `isPublished` to false. Do not delete (R18, DB-17, FR-037).
7. Route refunds through the payment skill. A refund decision records the admin decision here. The money movement runs in `flutterwave-payments-and-refunds` (R22, FR-042). Never call Flutterwave from an admin action directly.
8. Return a typed result. Return the updated record or a plain error (CS-04, CS-06).

## Code skeleton

```ts
// src/features/admin/service.ts
export async function setProductPublished(input: PublishInput, ctx: AdminCtx): Promise<Result<Product>> {
  const before = await repo.findProduct(input.productId);
  if (!before) return { ok: false, error: "Product not found." };
  if (input.publish && before.productType === "WET" && !before.shelfLifeNote)
    return { ok: false, error: "A WET product needs a shelf-life note before it can be published." }; // FR-038, R11
  if (input.publish && before.priceKobo === PLACEHOLDER_PRICE)
    return { ok: false, error: "This price is not confirmed yet." }; // MON-14

  return db.$transaction(async (tx) => {
    const after = await repo.updateProduct(tx, before.id, { isPublished: input.publish });
    await audit.write(tx, { actor: ctx, action: "PRODUCT_PUBLISH", target: before.id, before, after }); // FR-044
    return { ok: true, data: after };
  });
}
```

## Traps

- Writing the audit entry outside the transaction (DB-10).
- Deleting a dish or product that an order references (R18).
- Trusting a role sent in the request body (SEC-04).
- Updating or deleting an audit row (R27, DB-16).
- Publishing a product that has no classification or a WET product without a shelf-life note (FR-038).
- Publishing a product with a null price snapshot field (DB-24, FR-071).
- Granting `ADMIN` from an `ADMIN` account (R31).
- Calling the payment provider from an admin action (R22).

## Verify before done

- [ ] Every admin route checks the role before any read or write.
- [ ] Every write and its audit entry share one transaction.
- [ ] No admin action deletes a referenced record.
- [ ] Publish gates are enforced on the server, not in the UI.
- [ ] Role changes require `SUPER_ADMIN`.

Tests to write: a wrong-role test that expects rejection, a test that checks the audit row exists after a success, a test that forces the audit write to fail and checks the change rolled back, a test that publishing a WET product without a shelf-life note fails, and a test that unpublishing a referenced dish keeps the row.