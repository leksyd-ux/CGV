import { Prisma } from "@prisma/client";
import type { CartItemSummary } from "@/features/cart/types";
import type { PaymentMethodKey } from "@/features/checkout/types";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";

export async function listUserOrders(userId: string, limit = 20) {
  return db.order.findMany({
    where: {
      userId,
      status: { not: "CANCELLED" },
    },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      totalKobo: true,
      createdAt: true,
      payment: { select: { method: true, status: true } },
      subOrders: { select: { type: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function findUserOrderByTxRef(
  userId: string,
  txRef: string,
): Promise<{ id: string; status: string } | null> {
  return db.order.findFirst({
    where: {
      userId,
      payment: { flutterwaveTxRef: txRef },
    },
    select: { id: true, status: true },
  });
}

export async function findPaymentByTxRef(txRef: string): Promise<{
  id: string;
  amountKobo: number;
  orderId: string;
  userId: string;
} | null> {
  const payment = await db.payment.findUnique({
    where: { flutterwaveTxRef: txRef },
    select: {
      id: true,
      amountKobo: true,
      orderId: true,
      order: { select: { userId: true } },
    },
  });
  if (!payment) return null;
  return {
    id: payment.id,
    amountKobo: payment.amountKobo,
    orderId: payment.orderId,
    userId: payment.order.userId,
  };
}

export type CancelUnpaidOrderResult =
  | { ok: true; orderNumber: string }
  | { ok: false; reason: "not_found" | "already_paid" };

/** Cancel an unpaid order so the customer can remove it while retaining audit history (R27, R40). */
export async function cancelUnpaidUserOrder(input: {
  userId: string;
  orderId: string;
}): Promise<CancelUnpaidOrderResult> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, userId: input.userId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        payment: { select: { id: true, status: true } },
      },
    });

    if (!order) {
      return { ok: false, reason: "not_found" } as const;
    }

    if (
      (order.status !== "PENDING_PAYMENT" && order.status !== "EXPIRED") ||
      order.payment?.status === "SUCCESSFUL"
    ) {
      return { ok: false, reason: "already_paid" } as const;
    }

    await tx.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
    });

    await tx.subOrder.updateMany({
      where: { orderId: order.id },
      data: { status: "CANCELLED" },
    });

    if (order.payment) {
      await tx.payment.update({
        where: { id: order.payment.id },
        data: { status: "FAILED" },
      });
    }

    await writeAudit(
      {
        actorType: "USER",
        actorId: input.userId,
        action: "ORDER_CANCELLED_BY_CUSTOMER",
        targetType: "Order",
        targetId: order.id,
        after: { previousStatus: order.status },
      },
      tx,
    );

    return { ok: true, orderNumber: order.orderNumber } as const;
  });
}

export async function findUserOrderById(userId: string, orderId: string) {
  const order = await db.order.findFirst({
    where: { id: orderId, userId },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      subtotalKobo: true,
      deliveryFeeKobo: true,
      totalKobo: true,
      createdAt: true,
      address: {
        select: {
          label: true,
          area: true,
          street: true,
          landmark: true,
          phone: true,
          zone: { select: { name: true } },
          deliveryArea: { select: { name: true } },
        },
      },
      payment: { select: { method: true, status: true, amountKobo: true } },
      subOrders: {
        select: {
          id: true,
          type: true,
          status: true,
          scheduledDate: true,
          subtotalKobo: true,
          notes: true,
          window: { select: { label: true, startTime: true, endTime: true } },
          claims: {
            select: {
              referenceCode: true,
              status: true,
              decisions: {
                select: { decision: true },
                orderBy: { createdAt: "desc" },
                take: 1,
              },
            },
            orderBy: { submittedAt: "desc" },
            take: 1,
          },
          items: {
            select: {
              id: true,
              quantity: true,
              unitPriceKobo: true,
              lineTotalKobo: true,
              dish: { select: { name: true } },
              product: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  return order;
}

export type CreateHeldOrderInput = {
  userId: string;
  addressId: string;
  windowId?: string;
  scheduledDate?: Date;
  orderNumber: string;
  txRef: string | null;
  paymentMethod: PaymentMethodKey;
  holdExpiresAt: Date;
  items: CartItemSummary[];
  subtotalKobo: number;
  cookedSubtotalKobo: number;
  pantrySubtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
};

export type CreateHeldOrderResult =
  { ok: true; orderId: string } | { ok: false; reason: "slot_full" };

class OutOfStockError extends Error {}
class HoldExpiredError extends Error {}

function subOrderCreateInput(
  type: "COOKED" | "PANTRY",
  subtotalKobo: number,
  items: CartItemSummary[],
) {
  return {
    type,
    status: "PENDING" as const,
    subtotalKobo,
    items: {
      create: items.map((item) => ({
        dishId: item.kind === "dish" ? item.itemId : null,
        productId: item.kind === "product" ? item.itemId : null,
        portionId: item.portionId,
        quantity: item.quantity,
        unitPriceKobo: item.unitPriceKobo,
        lineTotalKobo: item.lineTotalKobo,
      })),
    },
  };
}

export async function createHeldOrder(
  input: CreateHeldOrderInput,
): Promise<CreateHeldOrderResult> {
  return db.$transaction(
    async (tx) => {
      // R11: WET products are sold in COOKED sub-orders; DRY products stay in PANTRY.
      const cookedItems = input.items.filter(
        (item) => item.kind === "dish" || item.productType === "WET",
      );
      const pantryItems = input.items.filter(
        (item) => item.kind === "product" && item.productType === "DRY",
      );
      const subOrders = [
        ...(cookedItems.length > 0
          ? [
              subOrderCreateInput(
                "COOKED",
                input.cookedSubtotalKobo,
                cookedItems,
              ),
            ]
          : []),
        ...(pantryItems.length > 0
          ? [
              subOrderCreateInput(
                "PANTRY",
                input.pantrySubtotalKobo,
                pantryItems,
              ),
            ]
          : []),
      ];

      const order = await tx.order.create({
        data: {
          orderNumber: input.orderNumber,
          userId: input.userId,
          addressId: input.addressId,
          status: "PENDING_PAYMENT",
          subtotalKobo: input.subtotalKobo,
          deliveryFeeKobo: input.deliveryFeeKobo,
          totalKobo: input.totalKobo,
          holdExpiresAt: input.holdExpiresAt,
          subOrders: { create: subOrders },
          payment: {
            create: {
              method: input.paymentMethod,
              status: "PENDING",
              amountKobo: input.totalKobo,
              flutterwaveTxRef: input.txRef,
            },
          },
        },
        select: { id: true },
      });

      const cart = await tx.cart.findUnique({
        where: { userId: input.userId },
        select: { id: true },
      });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }

      await writeAudit(
        {
          actorType: "USER",
          actorId: input.userId,
          action: "ORDER_CREATED",
          targetType: "Order",
          targetId: order.id,
          after: {
            totalKobo: input.totalKobo,
            paymentMethod: input.paymentMethod,
          },
        },
        tx,
      );

      await writeAudit(
        {
          actorType: "USER",
          actorId: input.userId,
          action: "PAYMENT_INITIATED",
          targetType: "Order",
          targetId: order.id,
          after: {
            amountKobo: input.totalKobo,
            paymentMethod: input.paymentMethod,
            status: "PENDING",
          },
        },
        tx,
      );

      return { ok: true, orderId: order.id } as const;
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
}

async function decrementOrderStock(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<void> {
  const items = await tx.subOrderItem.findMany({
    where: { subOrder: { orderId } },
    select: {
      quantity: true,
      productId: true,
      dish: { select: { isSoldOut: true } },
    },
  });

  for (const item of items) {
    if (item.dish?.isSoldOut) {
      throw new OutOfStockError("dish sold out");
    }
    if (item.productId) {
      // R13, R15: conditional update; never below zero.
      const updated = await tx.product.updateMany({
        where: { id: item.productId, stockQuantity: { gte: item.quantity } },
        data: { stockQuantity: { decrement: item.quantity } },
      });
      if (updated.count !== 1) {
        throw new OutOfStockError("product out of stock");
      }
    }
  }
}

async function queueOrderConfirmedNotification(
  tx: Prisma.TransactionClient,
  input: { orderId: string; userId: string },
): Promise<void> {
  const idempotencyKey = `order-confirmed:${input.orderId}:SMS:v1`;
  await tx.notification.upsert({
    where: { idempotencyKey },
    update: {},
    create: {
      userId: input.userId,
      channel: "SMS",
      template: "ORDER_CONFIRMED",
      payload: { orderId: input.orderId },
      idempotencyKey,
    },
  });
}

export async function markPaymentFailed(input: {
  orderId: string;
  reason: string;
  action: "PAYMENT_CHARGE_FAILED" | "PAYMENT_FAILED";
}): Promise<boolean> {
  return db.$transaction(
    async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { orderId: input.orderId },
        select: { id: true, status: true },
      });
      if (!payment || payment.status !== "PENDING") {
        return false;
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });

      await writeAudit(
        {
          actorType: input.action === "PAYMENT_CHARGE_FAILED" ? "SYSTEM" : "WEBHOOK",
          action: input.action,
          targetType: "Order",
          targetId: input.orderId,
          after: { reason: input.reason, status: "FAILED" },
        },
        tx,
      );

      return true;
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
}

export async function markPaymentSuccessfulForReview(input: {
  paymentId: string;
  transactionId: string;
  reason: string;
  now: Date;
}): Promise<boolean> {
  return db.$transaction(
    async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: input.paymentId },
        select: { id: true, status: true, orderId: true },
      });
      if (!payment) return false;

      if (payment.status !== "SUCCESSFUL") {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "SUCCESSFUL",
            verifiedAt: input.now,
            flutterwaveTxId: input.transactionId,
          },
        });
      }

      await writeAudit(
        {
          actorType: "SYSTEM",
          action: "PAYMENT_REQUIRES_MANUAL_REVIEW",
          targetType: "Order",
          targetId: payment.orderId,
          after: {
            paymentId: payment.id,
            transactionId: input.transactionId,
            reason: input.reason,
          },
        },
        tx,
      );

      return true;
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
}

export type ConfirmOrderResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        "not_found" | "already_confirmed" | "hold_expired" | "out_of_stock";
    };

export async function confirmOrderPayment(input: {
  paymentId: string;
  transactionId: string;
  webhookEventId?: string;
  now: Date;
  allowLate?: boolean;
}): Promise<ConfirmOrderResult> {
  try {
    return await db.$transaction(
      async (tx) => {
        const payment = await tx.payment.findUnique({
          where: { id: input.paymentId },
          select: {
            id: true,
            status: true,
            amountKobo: true,
            orderId: true,
            order: {
              select: {
                id: true,
                userId: true,
                status: true,
                totalKobo: true,
                holdExpiresAt: true,
              },
            },
          },
        });

        if (!payment) {
          return { ok: false, reason: "not_found" } as const;
        }
        if (payment.status === "SUCCESSFUL") {
          return { ok: true } as const;
        }
        const isPendingOrder = payment.order.status === "PENDING_PAYMENT";
        const isExpiredOrder = payment.order.status === "EXPIRED";
        const holdIsValid =
          Boolean(payment.order.holdExpiresAt) &&
          (payment.order.holdExpiresAt?.getTime() ?? 0) > input.now.getTime();
        if (
          !isPendingOrder &&
          !(input.allowLate && isExpiredOrder)
        ) {
          return { ok: false, reason: "hold_expired" } as const;
        }
        if (isPendingOrder && !holdIsValid && !input.allowLate) {
          return { ok: false, reason: "hold_expired" } as const;
        }
        if (payment.amountKobo !== payment.order.totalKobo) {
          throw new Error("payment_amount_mismatch");
        }

        await decrementOrderStock(tx, payment.orderId);

        const updated = await tx.order.updateMany({
          where: input.allowLate
            ? {
                id: payment.orderId,
                status: { in: ["PENDING_PAYMENT", "EXPIRED"] },
              }
            : {
                id: payment.orderId,
                status: "PENDING_PAYMENT",
                holdExpiresAt: { gt: input.now },
              },
          data: { status: "CONFIRMED" },
        });
        if (updated.count !== 1) {
          throw new HoldExpiredError("hold expired");
        }

        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "SUCCESSFUL",
            verifiedAt: input.now,
            flutterwaveTxId: input.transactionId,
          },
        });

        if (input.webhookEventId) {
          await tx.webhookEvent.update({
            where: { id: input.webhookEventId },
            data: { processedAt: input.now },
          });
        }

        await queueOrderConfirmedNotification(tx, {
          orderId: payment.orderId,
          userId: payment.order.userId,
        });

        const confirmActorType = input.webhookEventId
          ? "WEBHOOK"
          : input.allowLate
            ? "SYSTEM"
            : "USER";
        const confirmActorId =
          confirmActorType === "USER" ? payment.order.userId : null;

        await writeAudit(
          {
            actorType: confirmActorType,
            actorId: confirmActorId,
            action: "ORDER_CONFIRMED",
            targetType: "Order",
            targetId: payment.orderId,
            after: { paymentId: payment.id },
          },
          tx,
        );

        await writeAudit(
          {
            actorType: confirmActorType,
            actorId: confirmActorId,
            action: "PAYMENT_VERIFIED",
            targetType: "Order",
            targetId: payment.orderId,
            after: {
              paymentId: payment.id,
              transactionId: input.transactionId,
              amountKobo: payment.amountKobo,
            },
          },
          tx,
        );

        return { ok: true } as const;
      },
      { timeout: 30_000, maxWait: 10_000 },
    );
  } catch (error) {
    if (error instanceof OutOfStockError) {
      return { ok: false, reason: "out_of_stock" };
    }
    if (error instanceof HoldExpiredError) {
      return { ok: false, reason: "hold_expired" };
    }
    throw error;
  }
}

export async function acceptCodOrder(input: {
  orderId: string;
  adminId: string;
  now: Date;
}): Promise<ConfirmOrderResult> {
  try {
    return await db.$transaction(
      async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: input.orderId },
          select: {
            id: true,
            userId: true,
            status: true,
            holdExpiresAt: true,
            payment: { select: { id: true, method: true, status: true } },
          },
        });

        if (!order || !order.payment) {
          return { ok: false, reason: "not_found" } as const;
        }
        if (order.payment.method !== "CASH_ON_DELIVERY") {
          return { ok: false, reason: "not_found" } as const;
        }
        if (order.status === "CONFIRMED") {
          return { ok: true } as const;
        }
        if (
          order.status !== "PENDING_PAYMENT" ||
          !order.holdExpiresAt ||
          order.holdExpiresAt.getTime() <= input.now.getTime()
        ) {
          return { ok: false, reason: "hold_expired" } as const;
        }

        await decrementOrderStock(tx, order.id);

        const updated = await tx.order.updateMany({
          where: {
            id: order.id,
            status: "PENDING_PAYMENT",
            holdExpiresAt: { gt: input.now },
          },
          data: { status: "CONFIRMED" },
        });
        if (updated.count !== 1) {
          throw new HoldExpiredError("hold expired");
        }

        await queueOrderConfirmedNotification(tx, {
          orderId: order.id,
          userId: order.userId,
        });

        await writeAudit(
          {
            actorType: "USER",
            actorId: input.adminId,
            action: "ORDER_COD_ACCEPTED",
            targetType: "Order",
            targetId: order.id,
            after: { paymentId: order.payment.id },
          },
          tx,
        );

        return { ok: true } as const;
      },
      { timeout: 30_000, maxWait: 10_000 },
    );
  } catch (error) {
    if (error instanceof OutOfStockError) {
      return { ok: false, reason: "out_of_stock" };
    }
    if (error instanceof HoldExpiredError) {
      return { ok: false, reason: "hold_expired" };
    }
    throw error;
  }
}
