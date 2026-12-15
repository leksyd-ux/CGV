---
name: flutterwave-payments-and-refunds
description: Use for any code that calls Flutterwave for a charge, handles a webhook, verifies a payment, or issues a refund. Trigger words: Flutterwave, webhook, signature, verify, transaction, charge, payment, refund, reference, tx_ref, amount, reconcile, chargeback. Load before writing any payment or refund code, and again when a webhook test fails.
---

# Flutterwave Payments and Refunds

This skill teaches the verification order for payments and refunds. The laws live in AGENTS.md (R6, R8 to R10, R22, R26, R27, R50), security.md (SEC-11 to SEC-14, SEC-31), money-and-billing.md (MON-11 to MON-19, MON-27, MON-30), and PRD FR-024, FR-028, FR-042, FR-059. The pass notes apply only to Phase 2 under FR-065 to FR-076.

## Steps

### Webhook

1. Read the raw request body. Keep it unchanged for the signature check. Do not parse it first.
2. Verify the signature. Compare it with the secret hash from the environment (SEC-01, SEC-11). If it is missing or wrong, return 401, log the rejection without the body, and stop (R9).
3. Store the event. Insert a `WebhookEvent` row with the event ID. If the insert hits the unique key, the event is already known. Return 200 and stop (R10, MON-13, DB-12).
4. Re-fetch the transaction. Call Flutterwave's verify endpoint with the transaction ID. Never trust the webhook body alone (SEC-13).
5. Match the reference and amount. The reference must equal `Payment.flutterwaveTxRef`. The amount in kobo must equal `Order.totalKobo` (MON-12, R8).
6. Confirm in one transaction. Set the Payment to SUCCESSFUL with `verifiedAt`. Set the Order to CONFIRMED. Decrement stock and firm up capacity (DB-10, R13, R14). Mark the `WebhookEvent` processed.
7. Handle a mismatch. Leave the order unconfirmed. Alert the admin (MON-12). Do not change stock.
8. Return 200 only after the transaction commits.

### Refund

1. Require an admin decision. The refund runs only from a recorded admin decision (R22, FR-059). Reject any other caller.
2. Require a reason. Reject the request if the reason is empty (MON-19, FR-042).
3. Sum prior refunds. Add up every refund on the Payment, or on the sub-order if the refund targets one (MON-16). This is a cumulative check.
4. Check the cap. The new amount plus the prior total must not exceed the amount paid (R26, MON-16).
5. Check for a duplicate. If a refund row already exists for this decision, return it. Do not call Flutterwave again (MON-17).
6. Call Flutterwave. Send the refund request for the transaction. Store the returned refund ID.
7. Write the rows in one transaction. Insert the `Refund`, update the Payment status (PARTIALLY or FULLY refunded), write the `AuditLog`, and link the decision with `refundId` (R27, MON-17).

### Membership Pass (Phase 2 pilot only)

- A pass refund uses the same refund function and requires an admin decision. Apply only the counsel-approved policy. A pass is not refunded by default (FR-075, MON-30).
- Never add a payment-plan, stored-card, token, mandate, or recurring charge path for a pass (R50, R36, MON-27).
- Confirm a pass only after the reference and kobo amount match, exactly as for an order (FR-065, R8).

## Code skeleton

```ts
// src/server/payments/flutterwave/webhook.ts
export async function handleWebhook(rawBody: string, signature: string) {
  if (!verifySignature(rawBody, signature)) return { status: 401 };      // R9, SEC-11
  const evt = JSON.parse(rawBody);
  const seen = await repo.insertWebhookEvent(evt.id, evt);              // R10
  if (seen.alreadyProcessed) return { status: 200 };                    // MON-13

  const tx = await flutterwave.verifyTransaction(evt.data.id);          // SEC-13
  const payment = await repo.findPaymentByRef(tx.tx_ref);
  if (!payment || payment.amountKobo !== toKobo(tx.amount) || tx.status !== "successful")
    return alertAdminAndHold(payment);                                  // MON-12

  await db.$transaction(async (t) => {
    await repo.markPaymentSuccessful(t, payment.id, tx.id);
    await repo.confirmOrder(t, payment.orderId);                       // DB-10
    await repo.markWebhookProcessed(t, evt.id);
  });
  return { status: 200 };
}
```

## Traps

- Confirming the order from the browser redirect (R8).
- Trusting the webhook body without re-fetching the transaction (SEC-13).
- Parsing the body before the signature check, which breaks the check.
- Processing a repeat webhook a second time (MON-13).
- Comparing amounts in naira or floats instead of kobo (MON-01).
- Capping each refund alone instead of the running total (MON-16).
- Calling the refund API twice after a timeout (MON-17).
- Letting an AI output start a refund (R22).

## Verify before done

- [ ] Signature check runs before any parsing or state change.
- [ ] Every event ID is stored once and replays are no-ops.
- [ ] The transaction is re-fetched from Flutterwave.
- [ ] Reference and kobo amount match before confirmation.
- [ ] Refunds check the cumulative cap and require a reason.
- [ ] Every refund and payment change writes an audit row.

Tests to write: a webhook with a bad signature returns 401 and changes nothing, a repeat webhook changes nothing, an amount mismatch leaves the order unconfirmed, a refund over the cumulative cap is rejected, a refund without a reason is rejected, and a refund call that times out does not create a second refund on retry.