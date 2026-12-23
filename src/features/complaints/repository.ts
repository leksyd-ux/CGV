import type {
  AdminDecision,
  ClaimStatus,
  LikelihoodBand,
  RefundReason,
  ReviewPriority,
} from "@prisma/client";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";
import {
  computeClaimDeadlines,
  customerStatusLabel,
  generateOpaqueCode,
  isWithinClaimWindow,
  OPEN_CLAIM_STATUSES,
} from "@/features/complaints/status";
import type {
  AdminComplaintDetailView,
  AdminComplaintQueueItem,
  CustomerComplaintStatusView,
} from "@/features/complaints/types";
import type { Result } from "@/lib/result";

const HIGH_PRIORITY_THRESHOLD_KOBO = 2_000_000; // NGN 20,000 (A-36)

export type StoredEvidencePhoto = {
  photoPath: string;
  sha256: string;
};

export function resolveClaimPriority(
  reason: RefundReason,
  requestedAmountKobo: number,
): ReviewPriority {
  if (
    reason === "SPOILED_OR_OFF" ||
    requestedAmountKobo >= HIGH_PRIORITY_THRESHOLD_KOBO
  ) {
    return "HIGH";
  }
  return "NORMAL";
}

/**
 * FR-055, R26, R27, R28: intake validation inside a single transaction locking
 * the SubOrder row so concurrent submissions cannot open two claims.
 */
export async function createRefundClaim(input: {
  customerId: string;
  orderId: string;
  subOrderId: string;
  reason: RefundReason;
  requestedAmountKobo: number;
  points: string[];
  photos: StoredEvidencePhoto[];
  now?: Date;
}): Promise<Result<{ referenceCode: string; responseDeadlineAt: Date }>> {
  const now = input.now ?? new Date();

  return db.$transaction(async (tx) => {
    // Row lock on SubOrder prevents duplicate concurrent open claims (R28).
    await tx.$queryRaw`SELECT "id" FROM "SubOrder" WHERE "id" = ${input.subOrderId}::uuid FOR UPDATE`;

    const subOrder = await tx.subOrder.findFirst({
      where: {
        id: input.subOrderId,
        orderId: input.orderId,
        order: { userId: input.customerId },
      },
      select: {
        id: true,
        subtotalKobo: true,
        order: {
          select: {
            id: true,
            createdAt: true,
            totalKobo: true,
            payment: { select: { status: true, amountKobo: true } },
          },
        },
        deliveryJob: { select: { deliveredAt: true } },
        claims: { select: { id: true, status: true } },
      },
    });

    if (!subOrder) {
      return { ok: false, error: "Order not found." };
    }

    const windowAnchor =
      subOrder.deliveryJob?.deliveredAt ?? subOrder.order.createdAt;
    if (!isWithinClaimWindow(windowAnchor, now)) {
      return {
        ok: false,
        error: "This order is outside the 48-hour complaint window.",
      };
    }

    const hasOpenClaim = subOrder.claims.some((claim) =>
      OPEN_CLAIM_STATUSES.has(claim.status),
    );
    if (hasOpenClaim) {
      return {
        ok: false,
        error: "There is already an open complaint for this order.",
      };
    }

    const paidCapKobo = Math.min(
      subOrder.subtotalKobo,
      subOrder.order.payment?.amountKobo ?? subOrder.order.totalKobo,
    );
    if (input.requestedAmountKobo > paidCapKobo) {
      return {
        ok: false,
        error: "Requested amount cannot exceed the amount paid for this item.",
      };
    }

    const referenceCode = generateOpaqueCode();
    const { claimDeadlineAt, responseDeadlineAt } = computeClaimDeadlines(now);
    const priority = resolveClaimPriority(
      input.reason,
      input.requestedAmountKobo,
    );

    const claim = await tx.refundClaim.create({
      data: {
        subOrderId: subOrder.id,
        customerId: input.customerId,
        referenceCode,
        reason: input.reason,
        requestedAmountKobo: input.requestedAmountKobo,
        status: "SUBMITTED",
        priority,
        submittedAt: now,
        claimDeadlineAt,
        responseDeadlineAt,
        evidence: {
          create: [
            ...input.points.map((text) => ({
              kind: "TEXT_POINT" as const,
              text,
            })),
            ...input.photos.map((photo) => ({
              kind: "PHOTO" as const,
              photoPath: photo.photoPath,
              sha256: photo.sha256,
            })),
          ],
        },
      },
      select: { id: true, referenceCode: true },
    });

    await writeAudit(
      {
        actorType: "USER",
        actorId: input.customerId,
        action: "CLAIM_SUBMITTED",
        targetType: "RefundClaim",
        targetId: claim.id,
        after: {
          referenceCode: claim.referenceCode,
          reason: input.reason,
          priority,
        },
      },
      tx,
    );

    return {
      ok: true,
      data: { referenceCode: claim.referenceCode, responseDeadlineAt },
    };
  });
}

/**
 * D-C4, D-C5, FR-060, SEC-04: customer-safe status view.
 * Returns null if missing OR owned by a different customer (anti-enumeration).
 * Never exposes AI score, band, flags, summary, admin name, photos, or UUIDs.
 */
export async function findCustomerComplaintStatus(
  customerId: string,
  referenceCode: string,
): Promise<CustomerComplaintStatusView | null> {
  const claim = await db.refundClaim.findFirst({
    where: {
      referenceCode: referenceCode.trim().toUpperCase(),
      customerId,
    },
    select: {
      referenceCode: true,
      status: true,
      customer: { select: { displayId: true } },
      decisions: {
        select: { decision: true, reason: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!claim) return null;

  const latestDecision = claim.decisions[0] ?? null;
  const statusLabel = customerStatusLabel(
    claim.status,
    latestDecision?.decision ?? null,
  );
  const showReason = statusLabel === "Approved" || statusLabel === "Rejected";

  return {
    displayId: claim.customer.displayId,
    referenceCode: claim.referenceCode,
    statusLabel,
    decisionReason: showReason ? (latestDecision?.reason ?? null) : null,
  };
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function mapQueueItem(
  claim: {
    id: string;
    referenceCode: string;
    reason: RefundReason;
    requestedAmountKobo: number;
    status: ClaimStatus;
    priority: ReviewPriority;
    submittedAt: Date;
    claimDeadlineAt: Date;
    responseDeadlineAt: Date | null;
    claimedById: string | null;
    claimedAt: Date | null;
    customer: { displayId: string };
    subOrder: {
      order: { orderNumber: string };
      deliveryJob: {
        failureReason: string | null;
        lateFlaggedAt: Date | null;
        proofRecipientName: string | null;
      } | null;
    };
    assessments: Array<{
      status: string;
      band: LikelihoodBand | null;
      score: number | null;
      rationale: string | null;
      flags: unknown;
      modelVersion: string;
    }>;
  },
  now = new Date(),
): AdminComplaintQueueItem {
  const latest = claim.assessments[0] ?? null;
  const hoursUntilClaimDeadline = Math.round(
    (claim.claimDeadlineAt.getTime() - now.getTime()) / (60 * 60 * 1000),
  );
  const codeChecks: string[] = [];
  if (claim.subOrder.deliveryJob?.lateFlaggedAt) {
    codeChecks.push("Late delivery flagged");
  }
  if (claim.subOrder.deliveryJob?.failureReason) {
    codeChecks.push(`Failure: ${claim.subOrder.deliveryJob.failureReason}`);
  }
  if (!claim.subOrder.deliveryJob?.proofRecipientName) {
    codeChecks.push("No delivery recipient proof recorded");
  }

  return {
    id: claim.id,
    referenceCode: claim.referenceCode,
    orderNumber: claim.subOrder.order.orderNumber,
    customerDisplayId: claim.customer.displayId,
    reason: claim.reason,
    requestedAmountKobo: claim.requestedAmountKobo,
    status: claim.status,
    priority: claim.priority,
    submittedAt: claim.submittedAt,
    claimDeadlineAt: claim.claimDeadlineAt,
    responseDeadlineAt: claim.responseDeadlineAt,
    claimedById: claim.claimedById,
    claimedAt: claim.claimedAt,
    hoursUntilClaimDeadline,
    isClaimOverdue:
      !claim.claimedById && now.getTime() > claim.claimDeadlineAt.getTime(),
    isResponseOverdue:
      OPEN_CLAIM_STATUSES.has(claim.status) &&
      claim.responseDeadlineAt !== null &&
      now.getTime() > claim.responseDeadlineAt.getTime(),
    latestAssessment: latest
      ? {
          status: latest.status,
          band: latest.band,
          score: latest.score,
          rationale: latest.rationale,
          flags: readStringArray(latest.flags),
          modelVersion: latest.modelVersion,
        }
      : null,
    codeChecks,
  };
}

/** C4.2: Unclaimed complaints first, sorted by claimDeadlineAt ascending. */
export async function listAdminComplaints(
  now = new Date(),
): Promise<AdminComplaintQueueItem[]> {
  const claims = await db.refundClaim.findMany({
    select: {
      id: true,
      referenceCode: true,
      reason: true,
      requestedAmountKobo: true,
      status: true,
      priority: true,
      submittedAt: true,
      claimDeadlineAt: true,
      responseDeadlineAt: true,
      claimedById: true,
      claimedAt: true,
      customer: { select: { displayId: true } },
      subOrder: {
        select: {
          order: { select: { orderNumber: true } },
          deliveryJob: {
            select: {
              failureReason: true,
              lateFlaggedAt: true,
              proofRecipientName: true,
            },
          },
        },
      },
      assessments: {
        select: {
          status: true,
          band: true,
          score: true,
          rationale: true,
          flags: true,
          modelVersion: true,
        },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: [{ claimDeadlineAt: "asc" }],
  });

  return claims
    .map((claim) => mapQueueItem(claim, now))
    .sort((a, b) => {
      const aUnclaimed = a.claimedById === null ? 0 : 1;
      const bUnclaimed = b.claimedById === null ? 0 : 1;
      if (aUnclaimed !== bUnclaimed) return aUnclaimed - bUnclaimed;
      return a.claimDeadlineAt.getTime() - b.claimDeadlineAt.getTime();
    });
}

export async function findAdminComplaintById(
  claimId: string,
  now = new Date(),
): Promise<AdminComplaintDetailView | null> {
  const claim = await db.refundClaim.findUnique({
    where: { id: claimId },
    select: {
      id: true,
      referenceCode: true,
      subOrderId: true,
      customerId: true,
      reason: true,
      requestedAmountKobo: true,
      status: true,
      priority: true,
      submittedAt: true,
      claimDeadlineAt: true,
      responseDeadlineAt: true,
      claimedById: true,
      claimedAt: true,
      customer: { select: { displayId: true } },
      subOrder: {
        select: {
          type: true,
          subtotalKobo: true,
          order: { select: { orderNumber: true } },
          deliveryJob: {
            select: {
              failureReason: true,
              lateFlaggedAt: true,
              proofRecipientName: true,
            },
          },
        },
      },
      evidence: {
        select: { kind: true, text: true },
        orderBy: { createdAt: "asc" },
      },
      assessments: {
        select: {
          status: true,
          band: true,
          score: true,
          rationale: true,
          flags: true,
          evidenceFor: true,
          evidenceMissing: true,
          modelVersion: true,
        },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      decisions: {
        select: {
          id: true,
          decision: true,
          amountKobo: true,
          reason: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!claim) return null;

  const priorClaimCount = await db.refundClaim.count({
    where: {
      customerId: claim.customerId,
      id: { not: claim.id },
    },
  });

  const latestAssessment = claim.assessments[0] ?? null;

  return {
    ...mapQueueItem(claim, now),
    subOrderId: claim.subOrderId,
    subOrderType: claim.subOrder.type,
    subOrderSubtotalKobo: claim.subOrder.subtotalKobo,
    points: claim.evidence
      .filter((item) => item.kind === "TEXT_POINT" && item.text)
      .map((item) => item.text as string),
    photoCount: claim.evidence.filter((item) => item.kind === "PHOTO").length,
    evidenceFor: readStringArray(latestAssessment?.evidenceFor),
    evidenceMissing: readStringArray(latestAssessment?.evidenceMissing),
    decisions: claim.decisions,
    priorClaimCount,
  };
}

/** C4.3: Concurrency-safe conditional claim + AuditLog in one transaction. */
export async function claimComplaintAtomically(input: {
  claimId: string;
  adminId: string;
  now?: Date;
}): Promise<Result<{ claimedAt: Date }>> {
  const now = input.now ?? new Date();

  return db.$transaction(async (tx) => {
    const updated = await tx.refundClaim.updateMany({
      where: {
        id: input.claimId,
        claimedById: null,
      },
      data: {
        claimedById: input.adminId,
        claimedAt: now,
        status: "IN_REVIEW",
      },
    });

    if (updated.count === 0) {
      return { ok: false, error: "Already claimed" };
    }

    await writeAudit(
      {
        actorType: "USER",
        actorId: input.adminId,
        action: "CLAIM_CLAIMED",
        targetType: "RefundClaim",
        targetId: input.claimId,
        after: { claimedAt: now.toISOString() },
      },
      tx,
    );

    return { ok: true, data: { claimedAt: now } };
  });
}

function statusForDecision(decision: AdminDecision): ClaimStatus {
  switch (decision) {
    case "APPROVE_FULL":
      return "APPROVED";
    case "APPROVE_PARTIAL":
      return "PARTIALLY_APPROVED";
    case "REJECT":
      return "REJECTED";
    case "REQUEST_MORE_EVIDENCE":
      return "MORE_EVIDENCE_REQUESTED";
  }
}

/**
 * C4.4, DB-10, R22, R26, R27: Record ClaimDecision, optional capped Refund record,
 * update claim status + decidedAt, and write AuditLog in one transaction.
 * Never calls Flutterwave directly.
 */
export async function recordComplaintDecision(input: {
  claimId: string;
  adminId: string;
  decision: AdminDecision;
  amountKobo?: number;
  reason: string;
  now?: Date;
}): Promise<Result<{ status: ClaimStatus; refundId: string | null }>> {
  const now = input.now ?? new Date();

  return db.$transaction(async (tx) => {
    const claim = await tx.refundClaim.findUnique({
      where: { id: input.claimId },
      select: {
        id: true,
        claimedById: true,
        requestedAmountKobo: true,
        subOrderId: true,
        subOrder: {
          select: {
            subtotalKobo: true,
            order: {
              select: {
                id: true,
                payment: {
                  select: { id: true, amountKobo: true, status: true },
                },
              },
            },
          },
        },
      },
    });

    if (!claim) {
      return { ok: false, error: "Complaint not found." };
    }
    if (!claim.claimedById) {
      return { ok: false, error: "Claim this complaint before deciding." };
    }
    if (claim.claimedById !== input.adminId) {
      return { ok: false, error: "Claimed by another admin" };
    }

    let refundId: string | null = null;
    let refundAmountKobo: number | null = null;

    if (
      input.decision === "APPROVE_FULL" ||
      input.decision === "APPROVE_PARTIAL"
    ) {
      const payment = claim.subOrder.order.payment;
      if (!payment || payment.status === "FAILED") {
        return {
          ok: false,
          error: "No eligible payment found for a refund.",
        };
      }

      const existingRefunds = await tx.refund.aggregate({
        where: { paymentId: payment.id },
        _sum: { amountKobo: true },
      });
      const alreadyRefundedKobo = existingRefunds._sum.amountKobo ?? 0;
      const maxRemainingKobo = Math.max(
        0,
        Math.min(
          claim.subOrder.subtotalKobo,
          payment.amountKobo - alreadyRefundedKobo,
        ),
      );

      refundAmountKobo =
        input.decision === "APPROVE_FULL"
          ? Math.min(claim.requestedAmountKobo, maxRemainingKobo)
          : (input.amountKobo ?? 0);

      if (refundAmountKobo <= 0 || refundAmountKobo > maxRemainingKobo) {
        return {
          ok: false,
          error: "Refund amount cannot exceed the remaining amount paid.",
        };
      }

      const refund = await tx.refund.create({
        data: {
          paymentId: payment.id,
          subOrderId: claim.subOrderId,
          amountKobo: refundAmountKobo,
          reason: input.reason,
          issuedById: input.adminId,
        },
        select: { id: true },
      });
      refundId = refund.id;
    }

    const nextStatus = statusForDecision(input.decision);
    await tx.claimDecision.create({
      data: {
        claimId: claim.id,
        adminId: input.adminId,
        decision: input.decision,
        amountKobo: refundAmountKobo,
        reason: input.reason,
        refundId,
      },
    });

    await tx.refundClaim.update({
      where: { id: claim.id },
      data: {
        status: nextStatus,
        decidedAt: now,
        decidedById: input.adminId,
      },
    });

    await writeAudit(
      {
        actorType: "USER",
        actorId: input.adminId,
        action: "CLAIM_DECIDED",
        targetType: "RefundClaim",
        targetId: claim.id,
        after: {
          decision: input.decision,
          status: nextStatus,
          refundId,
          amountKobo: refundAmountKobo,
        },
      },
      tx,
    );

    return { ok: true, data: { status: nextStatus, refundId } };
  }, { timeout: 15000, maxWait: 10000 });
}

/** C4.5: Flag unclaimed/undecided overdue complaints to every SUPER_ADMIN. */
export async function flagOverdueComplaints(now = new Date()): Promise<number> {
  const [overdueClaims, superAdmins] = await Promise.all([
    db.refundClaim.findMany({
      where: {
        status: {
          in: ["SUBMITTED", "ASSESSED", "IN_REVIEW", "MORE_EVIDENCE_REQUESTED"],
        },
        OR: [
          { claimedById: null, claimDeadlineAt: { lt: now } },
          { responseDeadlineAt: { lt: now } },
        ],
      },
      select: { id: true, referenceCode: true },
    }),
    db.user.findMany({
      where: { role: "SUPER_ADMIN", deletedAt: null },
      select: { id: true },
    }),
  ]);

  let flagged = 0;
  for (const claim of overdueClaims) {
    for (const admin of superAdmins) {
      const idempotencyKey = `complaint-overdue:${claim.id}:${admin.id}`;
      await db.notification.upsert({
        where: { idempotencyKey },
        update: {},
        create: {
          userId: admin.id,
          channel: "IN_APP",
          template: "COMPLAINT_OVERDUE",
          payload: { referenceCode: claim.referenceCode },
          idempotencyKey,
        },
      });
    }
    flagged += 1;
  }

  return flagged;
}

/** D-C8, R31, SEC-05: Only SUPER_ADMIN may grant or revoke isComplaintHandler. */
export async function setComplaintHandlerFlag(input: {
  actorId: string;
  targetUserId: string;
  isComplaintHandler: boolean;
}): Promise<Result<{ isComplaintHandler: boolean }>> {
  return db.$transaction(async (tx) => {
    const target = await tx.user.findFirst({
      where: { id: input.targetUserId, deletedAt: null },
      select: { id: true, role: true, isComplaintHandler: true },
    });

    if (!target || (target.role !== "ADMIN" && target.role !== "SUPER_ADMIN")) {
      return { ok: false, error: "Select an admin account." };
    }

    await tx.user.update({
      where: { id: target.id },
      data: { isComplaintHandler: input.isComplaintHandler },
    });

    await writeAudit(
      {
        actorType: "USER",
        actorId: input.actorId,
        action: "COMPLAINT_HANDLER_UPDATED",
        targetType: "User",
        targetId: target.id,
        before: { isComplaintHandler: target.isComplaintHandler },
        after: { isComplaintHandler: input.isComplaintHandler },
      },
      tx,
    );

    return {
      ok: true,
      data: { isComplaintHandler: input.isComplaintHandler },
    };
  });
}
