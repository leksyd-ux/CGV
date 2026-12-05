---
name: notifications
description: Use for any new SMS, email, or admin alert, including order confirmation, rider assignment, out for delivery, delivered, refund status, late delivery alert, and failed payment alert. Trigger words: notify, SMS, email, alert, message, idempotency, consent, marketing, retry, send, template, admin alert. Load before adding any message that goes to a customer or an admin.
---

# Notifications

This skill teaches how to send a message once, with consent, and with a record of what happened. The laws come from PRD FR-029, FR-045 to FR-048, FR-060, PRD 7.5, AGENTS.md (R23, R39, Section 4.2), and security.md (SEC-15 to SEC-18, SEC-16). No rules file covers notifications, so these PRD and AGENTS rules are the source.

## Steps

1. Name the event and its requirement. Find the FR row for the message: FR-029 (order confirmation), FR-045 (rider assignment, out for delivery, delivered), FR-046 (email), FR-048 (admin alert), FR-060 (refund status).
2. Check consent. Transactional messages about an order or claim are sent under the contract basis (PRD 7.5). Marketing messages need `marketingOptIn` true (R39, SEC-18). Never send marketing without it.
3. Check the content. Include only the fields the message needs. Never include the AI score, band, or flags (R23, FR-060). Never include a full phone number or card data in the body or a log (SEC-16).
4. Build the idempotency key. Use `<template>:<entityId>:<channel>:<event version>`. The key must be the same every time the same event repeats (DB-13, FR-045).
5. Insert the Notification row first. Write the row with `sentAt` empty. The unique key blocks a second row for the same event (DB-13).
6. Queue the send. Do not send inside the request that caused the event. A background worker sends it (AGENTS 4.2, `background-jobs`).
7. Send and record. On success, set `sentAt`. On failure, increment `failedCount`.
8. Retry up to three times. Retry on the send path up to three attempts (FR-046). After the third failure, keep the row and alert the admin (FR-048).
9. Alert the admin on time. Late delivery and failed payment alerts reach the admin within 2 minutes (FR-048).
10. Meet the timing target. Order confirmation SMS goes out within 60 seconds of confirmation (FR-029).

## Code skeleton

```ts
// src/features/notifications/service.ts
export async function queueSms(input: { userId: string; template: string; entityId: string; version: number }) {
  const user = await repo.getUser(input.userId);
  if (!user || user.deletedAt) return { ok: false, error: "Recipient not found." };

  const key = `${input.template}:${input.entityId}:SMS:v${input.version}`; // DB-13, FR-045
  return repo.insertNotificationOnce({
    userId: user.id, channel: "SMS", template: input.template,
    payload: { entityId: input.entityId }, idempotencyKey: key,
  });
}
```

## Traps

- Sending inside the request that caused the event, so a retry sends twice.
- Sending before the row is saved, so there is no record of the send.
- Sending marketing to a user without `marketingOptIn` (R39).
- Putting the AI score, band, or flags in a message (R23).
- Logging the full phone number or message body (SEC-16).
- Retrying forever instead of stopping at three attempts.
- Building the idempotency key from a timestamp, so every retry looks new.
- Sending the OTP through this system. Supabase Auth sends the OTP (FR-045 note, SEC-06).

## Verify before done

- [ ] Each message maps to an FR ID.
- [ ] Marketing messages check consent.
- [ ] The idempotency key is deterministic.
- [ ] The row is saved before the send.
- [ ] Sends run in a worker, not in the request.
- [ ] Retries stop at three, then alert the admin.
- [ ] No score, flag, or full phone number appears in the content or logs.

Tests to write: a test that repeating the same event creates one row, a test that marketing is skipped without consent, a test that a failed send increments `failedCount`, a test that three failures trigger the admin alert, a test that the body has no AI score, and a test that logs have no full phone number.