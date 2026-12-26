import type { AiJobStatus, Prisma } from "@prisma/client";
import { createComplaintAiClient } from "@/server/ai/complaints/http-client";
import { loadAiComplaintsConfig } from "@/server/ai/complaints/client";
import { buildMinimizedClaimInput } from "@/server/ai/complaints/input-builder";
import { runComplaintSummaryJob } from "@/server/jobs/complaint-summary";
import { db } from "@/server/db/client";
import { logger } from "@/server/logger";

type ClaimForAssessment = Prisma.RefundClaimGetPayload<{
  select: {
    id: true;
    reason: true;
    requestedAmountKobo: true;
    subOrder: {
      select: {
        items: {
          select: {
            quantity: true;
            lineTotalKobo: true;
            dish: { select: { name: true } };
            product: { select: { name: true } };
          };
        };
        deliveryJob: {
          select: {
            deliveredAt: true;
            failedAt: true;
            failureReason: true;
            proofRecipientName: true;
            cashCollectedKobo: true;
            failureNote: true;
          };
        };
        order: {
          select: {
            id: true;
            scheduledDate: true;
            userId: true;
            window: { select: { label: true; startTime: true; endTime: true } };
          };
        };
      };
    };
    evidence: { select: { kind: true; text: true } };
  };
}>;

async function assessOneClaim(
  claim: ClaimForAssessment,
  client: NonNullable<ReturnType<typeof createComplaintAiClient>>,
) {
  const prior = await db.refundClaim.findMany({
    where: {
      customerId: claim.subOrder.order.userId,
      id: { not: claim.id },
      submittedAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
    },
    select: { status: true },
  });
  const approved = prior.filter((c) => c.status === "APPROVED").length;
  const rejected = prior.filter((c) => c.status === "REJECTED").length;

  const input = buildMinimizedClaimInput({
    claimId: claim.id,
    reason: claim.reason,
    requestedAmountKobo: claim.requestedAmountKobo,
    customerPoints: claim.evidence
      .filter((e) => e.kind === "TEXT_POINT" && e.text)
      .map((e) => e.text as string),
    orderItems: claim.subOrder.items.map((item) => ({
      name: item.dish?.name ?? item.product?.name ?? "Item",
      quantity: item.quantity,
      lineTotalKobo: item.lineTotalKobo,
    })),
    window: null,
    deliveryRecord: claim.subOrder.deliveryJob
      ? {
          deliveredAt: claim.subOrder.deliveryJob.deliveredAt,
          failedAt: claim.subOrder.deliveryJob.failedAt,
          failureReason: claim.subOrder.deliveryJob.failureReason,
          proofRecipientName: claim.subOrder.deliveryJob.proofRecipientName,
          cashCollectedKobo: claim.subOrder.deliveryJob.cashCollectedKobo,
          failureNote: claim.subOrder.deliveryJob.failureNote,
        }
      : null,
    claimHistoryCounts: {
      last90DaysTotal: prior.length,
      approved,
      rejected,
    },
    photoCount: claim.evidence.filter((e) => e.kind === "PHOTO").length,
  });

  const result = await runComplaintSummaryJob({ input, client });
  if (!result) return "skipped" as const;

  const status: AiJobStatus =
    result.flags.includes("MODEL_UNAVAILABLE") && result.band === null
      ? "FAILED"
      : "DONE";

  await db.claimAssessment.deleteMany({
    where: {
      claimId: claim.id,
      status: { in: ["PENDING", "FAILED"] },
    },
  });

  await db.claimAssessment.create({
    data: {
      claimId: claim.id,
      modelVersion: result.modelVersion,
      band: result.band,
      score: result.score,
      evidenceFor: result.evidenceFor,
      evidenceMissing: result.evidenceMissing,
      flags: result.flags,
      rationale: result.rationale,
      status,
    },
  });

  return status === "DONE" ? ("assessed" as const) : ("unavailable" as const);
}

export async function assessPendingComplaints(opts?: {
  limit?: number;
}): Promise<{ assessed: number; unavailable: number; skipped: number; disabled: boolean }> {
  let config;
  try {
    config = loadAiComplaintsConfig();
  } catch (error) {
    // Hard gate (Q28/AIP-29): misconfiguration/disabled-by-policy => no-op, never throws into job runner.
    logger.warn("ai.complaint_summary.disabled", {
      reason: error instanceof Error ? error.message : "invalid_config",
    });
    return { assessed: 0, unavailable: 0, skipped: 0, disabled: true };
  }

  const client = createComplaintAiClient(config);
  if (!config.enabled || !client) {
    return { assessed: 0, unavailable: 0, skipped: 0, disabled: true };
  }

  const claims = await db.refundClaim.findMany({
    where: {
      OR: [
        { assessments: { none: {} } },
        { assessments: { every: { status: { in: ["PENDING", "FAILED"] } } } },
      ],
    },
    orderBy: { submittedAt: "asc" },
    take: opts?.limit ?? 10,
    select: {
      id: true,
      reason: true,
      requestedAmountKobo: true,
      subOrder: {
        select: {
          items: {
            select: {
              quantity: true,
              lineTotalKobo: true,
              dish: { select: { name: true } },
              product: { select: { name: true } },
            },
          },
          deliveryJob: {
            select: {
              deliveredAt: true,
              failedAt: true,
              failureReason: true,
              proofRecipientName: true,
              cashCollectedKobo: true,
              failureNote: true,
            },
          },
          order: {
            select: {
              id: true,
              userId: true,
            },
          },
        },
      },
      evidence: { select: { kind: true, text: true } },
    },
  });

  let assessed = 0;
  let unavailable = 0;
  let skipped = 0;
  for (const claim of claims) {
    try {
      const outcome = await assessOneClaim(claim, client);
      if (outcome === "assessed") assessed += 1;
      else if (outcome === "unavailable") unavailable += 1;
      else skipped += 1;
    } catch (error) {
      logger.error("ai.complaint_summary.job_failed", {
        claimId: claim.id,
        reason: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  return { assessed, unavailable, skipped, disabled: false };
}
