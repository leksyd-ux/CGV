import { writeAuditBestEffort } from "@/server/audit/write";
import {
  confirmOrderPayment,
  markPaymentFailed,
  markPaymentSuccessfulForReview,
} from "@/server/db/order-repository";
import { db } from "@/server/db/client";
import { logger } from "@/server/logger";
import { createFlutterwaveGateway } from "@/server/payments/flutterwave/fetch-gateway";
import type { FlutterwaveGateway } from "@/server/payments/flutterwave/gateway";

export type ReconcileResult = {
  checked: number;
  confirmed: number;
  failed: number;
  pending: number;
  manualReview: number;
  errors: number;
};

/**
 * Rescues payments where the webhook or customer return was missed. Runs as a
 * scheduled background job (A-28 scheduler still selects the trigger).
 */
export async function reconcilePendingPayments(input: {
  now?: Date;
  limit?: number;
  gateway?: FlutterwaveGateway;
} = {}): Promise<ReconcileResult> {
  const now = input.now ?? new Date();
  const gateway = input.gateway ?? createFlutterwaveGateway();
  const result: ReconcileResult = {
    checked: 0,
    confirmed: 0,
    failed: 0,
    pending: 0,
    manualReview: 0,
    errors: 0,
  };

  if (!gateway.verifyTransactionByReference) {
    logger.error("payments.reconcile.unavailable", {
      reason: "gateway_missing_reference_verification",
    });
    result.errors += 1;
    return result;
  }

  const payments = await db.payment.findMany({
    where: {
      flutterwaveTxRef: { not: null },
      verifiedAt: null,
      status: { in: ["PENDING", "FAILED"] },
      createdAt: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
      order: { status: { in: ["PENDING_PAYMENT", "EXPIRED"] } },
    },
    select: {
      id: true,
      amountKobo: true,
      flutterwaveTxRef: true,
      orderId: true,
      status: true,
    },
    orderBy: { createdAt: "asc" },
    take: Math.min(Math.max(input.limit ?? 50, 1), 100),
  });

  for (const payment of payments) {
    const txRef = payment.flutterwaveTxRef;
    if (!txRef) continue;
    result.checked += 1;

    const verified = await gateway.verifyTransactionByReference(txRef);
    if (!verified.ok) {
      result.errors += 1;
      logger.error("payments.reconcile.verify_failed", {
        paymentId: payment.id,
        reason: verified.error,
      });
      continue;
    }

    if (verified.data.status === "pending") {
      result.pending += 1;
      continue;
    }

    if (verified.data.status === "failed") {
      if (payment.status === "PENDING") {
        await markPaymentFailed({
          orderId: payment.orderId,
          reason: "provider_failed",
          action: "PAYMENT_FAILED",
        });
      }
      result.failed += 1;
      continue;
    }

    if (
      verified.data.txRef !== txRef ||
      verified.data.amountKobo !== payment.amountKobo
    ) {
      await writeAuditBestEffort({
        actorType: "SYSTEM",
        action: "PAYMENT_AMOUNT_MISMATCH",
        targetType: "Order",
        targetId: payment.orderId,
        after: {
          expectedKobo: payment.amountKobo,
          actualKobo: verified.data.amountKobo,
          source: "reconcile",
        },
      });
      result.errors += 1;
      continue;
    }

    const confirmed = await confirmOrderPayment({
      paymentId: payment.id,
      transactionId: verified.data.transactionId,
      now,
      allowLate: true,
    });

    if (confirmed.ok) {
      result.confirmed += 1;
      await writeAuditBestEffort({
        actorType: "SYSTEM",
        action: "PAYMENT_RECONCILED",
        targetType: "Order",
        targetId: payment.orderId,
        after: {
          paymentId: payment.id,
          transactionId: verified.data.transactionId,
        },
      });
      continue;
    }

    await markPaymentSuccessfulForReview({
      paymentId: payment.id,
      transactionId: verified.data.transactionId,
      reason: confirmed.reason,
      now,
    });
    result.manualReview += 1;
    logger.error("payments.reconcile.manual_review", {
      orderId: payment.orderId,
      reason: confirmed.reason,
    });
  }

  return result;
}
