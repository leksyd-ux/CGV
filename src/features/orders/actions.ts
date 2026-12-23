"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Result } from "@/lib/result";
import { getCurrentUserSession } from "@/server/auth/session";
import { cancelUnpaidUserOrder } from "@/server/db/order-repository";
import { logger } from "@/server/logger";

const deleteOrderSchema = z.object({
  orderId: z.string().uuid("Choose an order to remove."),
});

export async function deleteUnpaidOrderAction(
  raw: unknown,
): Promise<Result<{ orderNumber: string }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = deleteOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid order request.",
    };
  }

  try {
    const result = await cancelUnpaidUserOrder({
      userId: user.id,
      orderId: parsed.data.orderId,
    });

    if (!result.ok) {
      return {
        ok: false,
        error:
          result.reason === "already_paid"
            ? "Paid or confirmed orders cannot be removed."
            : "Order not found.",
      };
    }

    revalidatePath("/orders");
    revalidatePath(`/orders/${parsed.data.orderId}`);
    return { ok: true, data: { orderNumber: result.orderNumber } };
  } catch (error) {
    logger.error("orders.delete_unpaid.failed", {
      orderId: parsed.data.orderId,
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not remove this order. Please try again.",
    };
  }
}
