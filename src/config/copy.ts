import type { AdminDecision, RefundReason } from "@prisma/client";

export const COMPLAINT_COPY = {
  reasons: {
    WRONG_ITEM: "Wrong item delivered",
    MISSING_ITEM: "Missing item",
    SPOILED_OR_OFF: "Spoiled or off",
    DAMAGED_PACK: "Damaged packaging",
    WRONG_PORTION: "Wrong portion size",
    LATE_DELIVERY: "Late delivery",
    NOT_RECEIVED: "Order not received",
    OTHER: "Other issue",
  } satisfies Record<RefundReason, string>,
  decisions: {
    APPROVE_FULL: "Approve full refund",
    APPROVE_PARTIAL: "Approve partial refund",
    REJECT: "Reject complaint",
    REQUEST_MORE_EVIDENCE: "Request more evidence",
  } satisfies Record<AdminDecision, string>,
  statusLabels: {
    underReview: "Under review",
    approved: "Approved",
    rejected: "Rejected",
  },
  photoGuide:
    "Photograph the item and its packaging only. Do not include people or the inside of your home.",
  responseWindow: "You will receive a decision within 3 to 5 business days.",
  claimWindowHours: 48,
} as const;
