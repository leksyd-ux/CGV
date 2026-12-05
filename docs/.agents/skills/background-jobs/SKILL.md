---
name: background-jobs
description: Use for any scheduled or queued work, including AI jobs, hold release, notification sending, late delivery flags, and dispatch flags. Trigger words: worker, job, queue, cron, schedule, background, retry, stuck, RUNNING, PENDING, MANUAL, release holds, late flag, dispatch flag. Load before writing any worker or scheduled task.
---

# Background Jobs

This skill teaches how to build a worker that claims a job, runs it once, and recovers from failure. The laws live in AGENTS.md (R12, R19, Section 4.2), ai-pipeline.md (AIP-12, AIP-21, AIP-22), database-schema.md (DB-08, DB-10), and PRD FR-036, FR-054, FR-056, PRD 6.6 and 6.9.9.

## Steps

1. Name the job type. Choose one: AI tagging, AI refund assessment, hold release, notification send, late flag, dispatch flag. Each type has its own table and states (AiJob, ClaimAssessment, Order, Notification, DeliveryJob).
2. Claim the batch. Pick a set of PENDING rows. Mark them RUNNING with a conditional update. Keep only the rows your update changed (see the stock skill, step 8).
3. Run the work outside any open transaction when it calls an outside service (AIP-22). Set the timeout: 10 seconds for tagging, 30 seconds for refund assessment (AIP-22).
4. On success, set the row to DONE and store the result (AIP-24).
5. On failure, increment `attempts`. Keep the error text short. If `attempts` reaches 3, set the row to MANUAL and alert the admin (AIP-21, ai-pipeline.md failure table).
6. Reset stuck jobs. A row that stays RUNNING for more than 5 minutes goes back to PENDING, unless its attempts are already at 3 (ai-pipeline.md failure table).
7. Release expired holds. Find orders in PENDING_PAYMENT with `holdExpiresAt` in the past. In one transaction, set them to EXPIRED and free their reserved capacity (R12, MON-24). Never confirm them.
8. Flag late deliveries. Find deliveries still undelivered 15 minutes after their window ends. Set `lateFlaggedAt` and alert the admin (FR-036, A-17).
9. Flag late dispatch. Find orders not dispatched within 2 hours of packing. Set `dispatchFlaggedAt` and alert the admin (FR-054, A-23).
10. Make every run safe to repeat. A second run on the same rows must change nothing new (ai-pipeline.md, AIP-12).
11. Schedule the job. The job must run at least once a minute (A-28). The scheduler choice is open. Do not choose it. Stop and ask (AGENTS 7).

## Code skeleton

```ts
// src/server/jobs/release-holds.ts
export async function releaseExpiredHolds(now: Date) {
  const expired = await db.order.findMany({
    where: { status: "PENDING_PAYMENT", holdExpiresAt: { lt: now } },
    select: { id: true },
    take: 100,
  });
  for (const o of expired) {
    await db.$transaction(async (tx) => {
      const res = await tx.order.updateMany({
        where: { id: o.id, status: "PENDING_PAYMENT" },   // never confirm an expired hold (R12)
        data: { status: "EXPIRED" },
      });
      if (res.count === 1) await repo.releaseCapacity(tx, o.id); // MON-24
    });
  }
}
```

## Traps

- Running AI or payment calls inside a request handler (R19, AIP-12).
- Running two workers on the same row because there was no claim step.
- Calling an outside service with no timeout (AIP-22).
- Retrying forever instead of stopping at 3 attempts.
- Leaving a RUNNING row stuck with no reset.
- Confirming an order inside the hold-release job (R12).
- Making a run depend on the previous run having finished.
- Choosing a scheduler without the owner's decision (A-28).

## Verify before done

- [ ] The job claims rows before it works on them.
- [ ] Each state change is a conditional update.
- [ ] Timeouts are set for every outside call.
- [ ] Attempts stop at 3, then MANUAL.
- [ ] Stuck RUNNING rows reset to PENDING.
- [ ] Hold release never confirms an order.
- [ ] A second run changes nothing new.

Tests to write: a test that two workers cannot both claim one row, a test that a timeout counts as a failed attempt, a test that the third failure sets MANUAL, a test that a stuck RUNNING row resets, a test that hold release leaves a confirmed order alone, and a test that running the job twice changes nothing on the second run.