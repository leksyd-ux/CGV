---
name: checkout-flow
description: Use for any change to the cart, checkout, holds, order creation, sub-order split, or cash-on-delivery path. Trigger words: cart, checkout, order, hold, PENDING_PAYMENT, sub-order, split, COD, cash on delivery, delivery window, minimum order, free delivery, order total. Load before building or changing checkout.
---

# Checkout Flow

This skill teaches the checkout sequence from cart to held order. The laws live in AGENTS.md (R2, R4 to R7, R11 to R14, R17, R50 to R53), money-and-billing.md (MON-04 to MON-11, MON-22 to MON-31), database-schema.md (DB-10, DB-23 to DB-26), and PRD FR-011 to FR-013, FR-022 to FR-029. The Membership Pass branch applies only to Phase 2 under FR-065 to FR-076.

## Steps

1. Load the cart. Check `Cart.expiresAt`. An expired cart is cleared, not used (R17, FR-022). Load every cart item from the database, not from the client.
2. Load prices from the database. Read each dish and product price in kobo. Apply the bulk rule for the 2 kg price (MON-05). Never read a price from the request (R2, MON-04).
3. Compute the subtotal in kobo. Multiply unit price by quantity, add the lines, and keep everything as integers (MON-01).
4. Check the minimums. Cooked subtotal must reach the one-bowl minimum (MON-06). Pantry subtotal must reach the pantry minimum (MON-07). Both checks run on the server.
5. Check the sold-out and stock state. Re-check each item. Sold-out dishes and out-of-stock products fail here (FR-013, FR-019, R16).
6. Split into sub-orders. Put WET and COOKED items in a COOKED sub-order. Put DRY items in a PANTRY sub-order (R11, FR-023). Do not mix them.
7. Check the delivery windows. For each sub-order, confirm the window is open for the chosen date and has capacity (FR-011, R14). A window closes 2 hours before it starts (A-16).
8. Compute the delivery fee. Read the fee from the customer's `DeliveryZone` (MON-10). Add it to the total. Apply free delivery above the threshold (MON-09).
9. Check COD. Offer COD only if every item is in a COOKED sub-order and the total is at or below the cap (MON-08, R5).
10. Write the hold in one transaction. Create one Order with status PENDING_PAYMENT and `holdExpiresAt` 15 minutes ahead (R12, FR-028). Create the sub-orders and items with `unitPriceKobo` and `lineTotalKobo` (DB-23). Reserve window capacity per date (R14). Confirm stock is still available (see the stock skill).
11. Hand off the payment. For card, bank, USSD, or bank account, create one Flutterwave charge for the whole order (MON-11, R6). Pass the amount in kobo and a unique transaction reference. Return the payment link.
12. Confirm the order later. The order moves to CONFIRMED only through the webhook path (`flutterwave-payments-and-refunds`) or, for COD, after the COD accept action (R8, FR-028).
13. Release expired holds. A scheduled job returns expired PENDING_PAYMENT orders to EXPIRED and frees their reserved capacity (MON-24, `background-jobs`).

## Pass purchase branch (Phase 2 pilot only)

A Membership Pass uses the normal checkout but skips delivery. Build this branch only under FR-065 to FR-076 after the owner approves the PRD v0.4 addendum.

1. Create one Order with no sub-orders and one Payment (MON-27, R50). Never store a card, token, or mandate and never create a recurring charge.
2. Skip the delivery-window, capacity, delivery-fee, free-delivery, and COD steps. A pass has no delivery.
3. Create the pass only after the same server-side verification as step 12: the Flutterwave reference and kobo amount must match (FR-065, R8, MON-27).
4. Set `MembershipPass.startsAt` at confirmation. Reject a second purchase while the user already holds an ACTIVE pass, inside a transaction that locks the user row (FR-076, DB-26).
5. Check pass status and remaining drops on the server for every later use. The client never sends status, drop count, or price tier (R51, SEC-31).

## Code skeleton

```ts
// src/features/checkout/service.ts
export async function placeOrder(ctx: CustomerCtx, input: CheckoutInput): Promise<Result<CheckoutResult>> {
  const cart = await repo.loadActiveCart(ctx.userId);            // R17
  if (!cart) return { ok: false, error: "Your cart has expired. Add items again." };

  const priced = pricing.priceCart(cart.items);                  // MON-04, MON-05, all kobo
  if (priced.cookedKobo < MIN_COOKED_KOBO)                       // MON-06
    return { ok: false, error: "Cooked orders start at one 1 kg bowl." };

  const split = splitByRouting(priced.lines);                    // R11, FR-023
  const fee = await repo.zoneFee(input.addressId);               // MON-10

  return db.$transaction(async (tx) => {
    const order = await repo.createHeldOrder(tx, { ...split, fee, holdMinutes: 15 }); // R12
    await repo.reserveCapacity(tx, split.windows);               // R14
    return { ok: true, data: { orderId: order.id, payment: await flutterwave.initCharge(order) } };
  });
}
```

## Traps

- Trusting a price, total, or fee sent by the client (R2).
- Storing money as a float (MON-01).
- Checking the minimum only in the UI (R4).
- Creating one payment per sub-order (R6).
- Mixing WET and DRY items in one sub-order (R11).
- Offering COD on a mixed order (R5).
- Confirming an order from the browser redirect (R8).
- Changing a price after the order exists, which breaks DB-23.
- Holding stock with no reserve field. The PRD has no `reservedStock` field, so the hold can only be a check at checkout plus a re-check at confirmation. Stop and ask (AGENTS 7) before inventing a field.
- Creating sub-orders, delivery windows, or a delivery fee for a pass purchase (MON-27, R50).
- Storing a card, token, or mandate for a pass, or creating a recurring charge (R50, R36).
- Letting the client decide pass status, remaining drops, or price tier (R51, SEC-31).

## Verify before done

- [ ] Every price, total, and fee is computed on the server in kobo.
- [ ] Minimums and COD rules are enforced on the server.
- [ ] Sub-orders follow the WET and DRY routing rule.
- [ ] One Flutterwave charge covers the whole order.
- [ ] The order is created as PENDING_PAYMENT with a 15-minute hold.
- [ ] Expired carts and expired holds are handled.
- [ ] A pass purchase creates one Order with no sub-orders, one Payment, and no stored card (Phase 2 only).

Tests to write: a test that a client-sent price is ignored, a test that a cooked order under the minimum fails, a test that COD is refused on a mixed order, a test that WET and DRY items land in separate sub-orders, a test that an expired cart is rejected, and a test that the hold expiry sets the order to EXPIRED.