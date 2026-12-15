import { Prisma } from "@prisma/client";
import type { CartItemSummary } from "@/features/cart/types";
import type { PaymentMethodKey } from "@/features/checkout/types";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";
import { reserveWindowCapacity } from "@/server/db/delivery-repository";

export async function listUserOrders(userId: string, limit = 20) {
  return db.order.findMany({
    where: { userId },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      totalKobo: true,
      createdAt: true,
      payment: { select: { method: true } },
      subOrders: { select: { type: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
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
  windowId: string;
  scheduledDate: Date;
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

async function createSubOrder(
  tx: Prisma.TransactionClient,
  input: {
    orderId: string;
    type: "COOKED" | "PANTRY";
    windowId: string;
    scheduledDate: Date;
    subtotalKobo: number;
    items: CartItemSummary[];
  },
): Promise<void> {
  await tx.subOrder.create({
    data: {
      orderId: input.orderId,
      type: input.type,
      status: "PENDING",
      windowId: input.windowId,
      scheduledDate: input.scheduledDate,
      subtotalKobo: input.subtotalKobo,
      items: {
        create: input.items.map((item) => ({
          dishId: item.kind === "dish" ? item.itemId : null,
          productId: item.kind === "product" ? item.itemId : null,
          portionId: item.portionId,
          quantity: item.quantity,
          unitPriceKobo: item.unitPriceKobo,
          lineTotalKobo: item.lineTotalKobo,
        })),
      },
    },
  });
}

export async function createHeldOrder(
  input: CreateHeldOrderInput,
): Promise<CreateHeldOrderResult> {
  return db.$transaction(async (tx) => {
    // R14, R15: one conditional update reserves the slot for the whole order.
    const reserved = await reserveWindowCapacity(tx, {
      windowId: input.windowId,
      date: input.scheduledDate,
    });
    if (!reserved) {
      return { ok: false, reason: "slot_full" } as const;
    }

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
      },
      select: { id: true },
    });

    const cookedItems = input.items.filter((item) => item.kind === "dish");
    const pantryItems = input.items.filter((item) => item.kind === "product");

    if (cookedItems.length > 0) {
      await createSubOrder(tx, {
        orderId: order.id,
        type: "COOKED",
        windowId: input.windowId,
        scheduledDate: input.scheduledDate,
        subtotalKobo: input.cookedSubtotalKobo,
        items: cookedItems,
      });
    }
    if (pantryItems.length > 0) {
      await createSubOrder(tx, {
        orderId: order.id,
        type: "PANTRY",
        windowId: input.windowId,
        scheduledDate: input.scheduledDate,
        subtotalKobo: input.pantrySubtotalKobo,
        items: pantryItems,
      });
    }

    await tx.payment.create({
      data: {
        orderId: order.id,
        method: input.paymentMethod,
        status: "PENDING",
        amountKobo: input.totalKobo,
        flutterwaveTxRef: input.txRef,
      },
    });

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

    return { ok: true, orderId: order.id } as const;
  });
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
  webhookEventId: string;
  now: Date;
}): Promise<ConfirmOrderResult> {
  try {
    return await db.$transaction(async (tx) => {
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
      if (
        payment.order.status !== "PENDING_PAYMENT" ||
        !payment.order.holdExpiresAt ||
        payment.order.holdExpiresAt.getTime() <= input.now.getTime()
      ) {
        return { ok: false, reason: "hold_expired" } as const;
      }
      if (payment.amountKobo !== payment.order.totalKobo) {
        throw new Error("payment_amount_mismatch");
      }

      await decrementOrderStock(tx, payment.orderId);

      const updated = await tx.order.updateMany({
        where: {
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

      await tx.webhookEvent.update({
        where: { id: input.webhookEventId },
        data: { processedAt: input.now },
      });

      await queueOrderConfirmedNotification(tx, {
        orderId: payment.orderId,
        userId: payment.order.userId,
      });

      await writeAudit(
        {
          actorType: "WEBHOOK",
          action: "ORDER_CONFIRMED",
          targetType: "Order",
          targetId: payment.orderId,
          after: { paymentId: payment.id },
        },
        tx,
      );

      return { ok: true } as const;
    });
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
    return await db.$transaction(async (tx) => {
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
    });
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
