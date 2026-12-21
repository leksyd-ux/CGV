import type { RefundReason } from "@prisma/client";
import type { MinimizedClaimInput } from "@/server/ai/complaints/schema";

export type RawClaimForAiInput = {
  claimId: string;
  reason: RefundReason;
  requestedAmountKobo: number;
  customerPoints: string[];
  orderItems: Array<{ name: string; quantity: number; lineTotalKobo: number }>;
  window: { label: string; startTime: string; endTime: string } | null;
  deliveryRecord: {
    deliveredAt: Date | null;
    failedAt: Date | null;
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
  // Optional forbidden fields accepted solely to guarantee they are stripped if passed by mistake.
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerLocation?: string;
  paymentDetails?: unknown;
};

/**
 * R25, SEC-29, AIP-06: Build a strictly minimized model input payload.
 * Never includes customer name, phone, address, location, or payment details.
 */
export function buildMinimizedClaimInput(
  raw: RawClaimForAiInput,
): MinimizedClaimInput {
  return {
    claimId: raw.claimId,
    reason: raw.reason,
    requestedAmountKobo: raw.requestedAmountKobo,
    customerPoints: raw.customerPoints.slice(0, 5).map((p) => p.slice(0, 100)),
    orderItems: raw.orderItems.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      lineTotalKobo: item.lineTotalKobo,
    })),
    window: raw.window
      ? {
          label: raw.window.label,
          startTime: raw.window.startTime,
          endTime: raw.window.endTime,
        }
      : null,
    deliveryRecord: raw.deliveryRecord
      ? {
          deliveredAt: raw.deliveryRecord.deliveredAt?.toISOString() ?? null,
          failedAt: raw.deliveryRecord.failedAt?.toISOString() ?? null,
          failureReason: raw.deliveryRecord.failureReason,
          proofRecipientName: raw.deliveryRecord.proofRecipientName,
          cashCollectedKobo: raw.deliveryRecord.cashCollectedKobo,
          failureNote: raw.deliveryRecord.failureNote,
        }
      : null,
    claimHistoryCounts: {
      last90DaysTotal: raw.claimHistoryCounts.last90DaysTotal,
      approved: raw.claimHistoryCounts.approved,
      rejected: raw.claimHistoryCounts.rejected,
    },
    photoCount: raw.photoCount,
  };
}
