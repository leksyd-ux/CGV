import type { LikelihoodBand, RefundReason } from "@prisma/client";
import { z } from "zod";

export const ALLOWED_CLAIM_FLAGS = [
  "DUPLICATE_IMAGE",
  "PHOTO_ITEM_MISMATCH",
  "TEXT_PHOTO_CONFLICT",
  "LATE_DELIVERY_RECORDED",
  "NO_PHOTO",
  "PHOTO_UNREADABLE",
  "HIGH_PRIOR_CLAIMS",
  "POLICY_NOT_MATCHED",
  "MODEL_UNCERTAIN",
  "MODEL_UNAVAILABLE",
] as const;

export type ClaimFlag = (typeof ALLOWED_CLAIM_FLAGS)[number];

const ALLOWED_FLAG_SET = new Set<string>(ALLOWED_CLAIM_FLAGS);

export const rawAssessmentOutputSchema = z.object({
  claim_id: z.string().uuid(),
  likelihood_band: z.string().optional(),
  score: z.number().int().min(0).max(100).nullable(),
  evidence_for: z.array(z.string().max(200)).max(5),
  evidence_missing: z.array(z.string().max(200)).max(5),
  flags: z.array(z.string()).default([]),
  policy_rule_id: z.string().uuid().nullable().optional(),
  rationale: z.string().max(300),
  model_version: z.string().max(100).optional(),
});

export type ValidatedComplaintAssessment = {
  claimId: string;
  band: LikelihoodBand;
  score: number | null;
  evidenceFor: string[];
  evidenceMissing: string[];
  flags: ClaimFlag[];
  droppedFlags: string[];
  policyRuleId: string | null;
  rationale: string;
};

/**
 * AIP-13, A-35: Compute LikelihoodBand strictly in code from the integer score.
 * Any band returned by the model is ignored.
 */
export function computeBandFromScore(score: number | null): LikelihoodBand {
  if (score === null) {
    return "INSUFFICIENT_EVIDENCE";
  }
  if (score >= 70) {
    return "LIKELY";
  }
  if (score >= 40) {
    return "POSSIBLE";
  }
  return "UNLIKELY";
}

/**
 * AIP-04, AIP-13, AIP-14, AIP-15: Validate model output against Zod schema,
 * drop unknown flags, and derive the band from the score in code.
 */
export function validateAssessmentOutput(
  raw: unknown,
):
  | { ok: true; data: ValidatedComplaintAssessment }
  | { ok: false; error: string } {
  const parsed = rawAssessmentOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "schema_validation_failed" };
  }

  const keptFlags: ClaimFlag[] = [];
  const droppedFlags: string[] = [];
  for (const flag of parsed.data.flags) {
    if (ALLOWED_FLAG_SET.has(flag)) {
      keptFlags.push(flag as ClaimFlag);
    } else {
      droppedFlags.push(flag);
    }
  }

  return {
    ok: true,
    data: {
      claimId: parsed.data.claim_id,
      band: computeBandFromScore(parsed.data.score),
      score: parsed.data.score,
      evidenceFor: parsed.data.evidence_for,
      evidenceMissing: parsed.data.evidence_missing,
      flags: keptFlags,
      droppedFlags,
      policyRuleId: parsed.data.policy_rule_id ?? null,
      rationale: parsed.data.rationale,
    },
  };
}

export type MinimizedClaimInput = {
  claimId: string;
  reason: RefundReason;
  requestedAmountKobo: number;
  customerPoints: string[];
  orderItems: Array<{ name: string; quantity: number; lineTotalKobo: number }>;
  window: { label: string; startTime: string; endTime: string } | null;
  deliveryRecord: {
    deliveredAt: string | null;
    failedAt: string | null;
    failureReason: string | null;
    proofRecipientName: string | null;
    cashCollectedKobo: number | null;
    failureNote: string | null;
  } | null;
  claimHistoryCounts: {
    last90DaysTotal: number;
    approved: number;
    rejected: number;
  };
  photoCount: number;
};
