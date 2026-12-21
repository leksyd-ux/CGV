import type {
  AdminDecision,
  ClaimStatus,
  LikelihoodBand,
  RefundReason,
  ReviewPriority,
} from "@prisma/client";

export type CustomerComplaintStatusLabel =
  "Under review" | "Approved" | "Rejected";

export type CustomerComplaintStatusView = {
  displayId: string;
  referenceCode: string;
  statusLabel: CustomerComplaintStatusLabel;
  decisionReason: string | null;
};

export type AdminComplaintQueueItem = {
  id: string;
  referenceCode: string;
  orderNumber: string;
  customerDisplayId: string;
  reason: RefundReason;
  requestedAmountKobo: number;
  status: ClaimStatus;
  priority: ReviewPriority;
  submittedAt: Date;
  claimDeadlineAt: Date;
  responseDeadlineAt: Date | null;
  claimedById: string | null;
  claimedAt: Date | null;
  hoursUntilClaimDeadline: number;
  isClaimOverdue: boolean;
  isResponseOverdue: boolean;
  latestAssessment: {
    status: string;
    band: LikelihoodBand | null;
    score: number | null;
    rationale: string | null;
    flags: string[];
    modelVersion: string;
  } | null;
  codeChecks: string[];
};

export type AdminComplaintDetailView = AdminComplaintQueueItem & {
  subOrderId: string;
  subOrderType: string;
  subOrderSubtotalKobo: number;
  points: string[];
  photoCount: number;
  evidenceFor: string[];
  evidenceMissing: string[];
  decisions: Array<{
    id: string;
    decision: AdminDecision;
    amountKobo: number | null;
    reason: string;
    createdAt: Date;
  }>;
  priorClaimCount: number;
};

export type ComplaintIntakeInput = {
  orderId: string;
  subOrderId: string;
  reason: RefundReason;
  requestedAmountKobo: number;
  points: string[];
};
