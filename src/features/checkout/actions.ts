"use server";

import { z } from "zod";
import { loadDeliveryAvailability } from "@/features/checkout/availability";
import { placeOrder } from "@/features/checkout/order-service";
import { loadCheckoutPreview } from "@/features/checkout/service";
import type {
  CheckoutPreview,
  DeliveryAvailability,
  PlacedOrder,
} from "@/features/checkout/types";
import type { Result } from "@/lib/result";
import { getCurrentUserSession } from "@/server/auth/session";
import { acceptCodOrder } from "@/server/db/order-repository";
import { logger } from "@/server/logger";
import { createFlutterwaveGateway } from "@/server/payments/flutterwave/fetch-gateway";

const previewSchema = z.object({
  addressId: z.string().uuid("Choose a delivery address."),
});

const createOrderSchema = z.object({
  addressId: z.string().uuid("Choose a delivery address."),
  windowId: z.string().uuid("Choose a delivery slot."),
  paymentMethod: z.enum([
    "FLUTTERWAVE_CARD",
    "FLUTTERWAVE_TRANSFER",
    "FLUTTERWAVE_USSD",
    "FLUTTERWAVE_BANK_ACCOUNT",
    "CASH_ON_DELIVERY",
  ]),
});

const acceptCodSchema = z.object({
  orderId: z.string().uuid("Choose a valid order."),
});

export async function createOrderAction(
  raw: unknown,
): Promise<Result<PlacedOrder>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = createOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your checkout details.",
    };
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000"
  ).replace(/\/$/, "");

  try {
    return await placeOrder(
      {
        userId: user.id,
        ...parsed.data,
        redirectUrl: `${appUrl}/orders`,
      },
      { gateway: createFlutterwaveGateway() },
    );
  } catch (error) {
    logger.error("checkout.order.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not place your order. Please try again.",
    };
  }
}

export async function acceptCodOrderAction(
  raw: unknown,
): Promise<Result<{ accepted: true }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    return { ok: false, error: "You do not have permission to do that." };
  }

  const parsed = acceptCodSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid order." };
  }

  try {
    const result = await acceptCodOrder({
      orderId: parsed.data.orderId,
      adminId: user.id,
      now: new Date(),
    });
    if (!result.ok) {
      const messages = {
        not_found: "Order not found.",
        already_confirmed: "Order is already confirmed.",
        hold_expired: "The order hold has expired.",
        out_of_stock: "Stock is no longer available.",
      } as const;
      return { ok: false, error: messages[result.reason] };
    }
    return { ok: true, data: { accepted: true } };
  } catch (error) {
    logger.error("checkout.cod_accept.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not accept this order. Please try again.",
    };
  }
}

export async function getDeliveryAvailabilityAction(
  raw: unknown,
): Promise<Result<DeliveryAvailability>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = previewSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Choose a delivery address.",
    };
  }

  try {
    return await loadDeliveryAvailability({
      userId: user.id,
      addressId: parsed.data.addressId,
    });
  } catch (error) {
    logger.error("checkout.availability.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not load delivery slots. Please try again.",
    };
  }
}

export async function getCheckoutPreviewAction(
  raw: unknown,
): Promise<Result<CheckoutPreview>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = previewSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Choose a delivery address.",
    };
  }

  try {
    return await loadCheckoutPreview({
      userId: user.id,
      addressId: parsed.data.addressId,
    });
  } catch (error) {
    logger.error("checkout.preview.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not load your order summary. Please try again.",
    };
  }
}
