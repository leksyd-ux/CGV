import { Prisma } from "@prisma/client";
import { writeAuditBestEffort } from "@/server/audit/write";
import { db } from "@/server/db/client";
import { confirmOrderPayment } from "@/server/db/order-repository";
import { logger } from "@/server/logger";
import type { FlutterwaveGateway } from "@/server/payments/flutterwave/gateway";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

function readTransactionId(body: unknown): string | null {
  if (!isRecord(body) || !isRecord(body.data)) return null;
  const id = body.data.id;
  if (typeof id === "number" || (typeof id === "string" && id.length > 0)) {
    return String(id);
  }
  return null;
}

async function markProcessed(eventId: string, now: Date): Promise<void> {
  await db.webhookEvent.update({
    where: { id: eventId },
    data: { processedAt: now },
  });
}

export async function processFlutterwaveWebhook(input: {
  body: unknown;
  gateway: FlutterwaveGateway;
  now?: Date;
}): Promise<{ status: number }> {
  const now = input.now ?? new Date();
  const transactionId = readTransactionId(input.body);
  if (!transactionId) {
    return { status: 400 };
  }

  const event = await db.webhookEvent.upsert({
    where: { eventId: transactionId },
    update: {},
    create: {
      provider: "flutterwave",
      eventId: transactionId,
      payload: input.body as Prisma.InputJsonValue,
    },
    select: { id: true, processedAt: true },
  });

  if (event.processedAt) {
    return { status: 200 };
  }

  const verified = await input.gateway.verifyTransaction(transactionId);
  if (!verified.ok) {
    logger.warn("flutterwave.webhook.verify_failed", {
      eventId: event.id,
    });
    return { status: 500 };
  }

  if (verified.data.status !== "successful") {
    await markProcessed(event.id, now);
    return { status: 200 };
  }

  const payment = await db.payment.findUnique({
    where: { flutterwaveTxRef: verified.data.txRef },
    select: { id: true, amountKobo: true, orderId: true },
  });

  if (!payment) {
    await markProcessed(event.id, now);
    logger.error("flutterwave.webhook.payment_not_found", {
      eventId: event.id,
    });
    return { status: 200 };
  }

  if (payment.amountKobo !== verified.data.amountKobo) {
    await markProcessed(event.id, now);
    await writeAuditBestEffort({
      actorType: "WEBHOOK",
      action: "PAYMENT_AMOUNT_MISMATCH",
      targetType: "Order",
      targetId: payment.orderId,
      after: {
        expectedKobo: payment.amountKobo,
        actualKobo: verified.data.amountKobo,
      },
    });
    logger.error("flutterwave.webhook.amount_mismatch", {
      orderId: payment.orderId,
    });
    return { status: 200 };
  }

  const confirmed = await confirmOrderPayment({
    paymentId: payment.id,
    transactionId: verified.data.transactionId,
    webhookEventId: event.id,
    now,
  });

  if (!confirmed.ok) {
    await markProcessed(event.id, now);
    await writeAuditBestEffort({
      actorType: "WEBHOOK",
      action:
        confirmed.reason === "out_of_stock"
          ? "STOCK_DECREMENT_FAILED"
          : "ORDER_HOLD_EXPIRED",
      targetType: "Order",
      targetId: payment.orderId,
      after: { reason: confirmed.reason },
    });
    logger.error("flutterwave.webhook.confirm_failed", {
      orderId: payment.orderId,
      reason: confirmed.reason,
    });
    return { status: 200 };
  }

  await markProcessed(event.id, now);
  await writeAuditBestEffort({
    actorType: "WEBHOOK",
    action: "PAYMENT_VERIFIED",
    targetType: "Order",
    targetId: payment.orderId,
    after: { transactionId: verified.data.transactionId },
  });

  return { status: 200 };
}
