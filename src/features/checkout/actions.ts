"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { loadDeliveryAvailability } from "@/features/checkout/availability";
import { placeOrder } from "@/features/checkout/order-service";
import { loadCheckoutPreview } from "@/features/checkout/service";
import type {
  CheckoutPreview,
  DeliveryAvailability,
  PlacedOrder,
} from "@/features/checkout/types";
import { resolveAppOrigin } from "@/lib/app-url";
import { isEmailVerified } from "@/lib/email-verification";
import type { Result } from "@/lib/result";
import { getCurrentUserSession } from "@/server/auth/session";
import { logger } from "@/server/logger";
import { createFlutterwaveGateway } from "@/server/payments/flutterwave/fetch-gateway";

const previewSchema = z.object({
  addressId: z.string().uuid("Choose a delivery address."),
});

const createOrderSchema = z.object({
  addressId: z.string().uuid("Choose a delivery address."),
  windowId: z.string().uuid().optional(),
  paymentMethod: z.enum([
    "FLUTTERWAVE_CARD",
    "FLUTTERWAVE_TRANSFER",
    "FLUTTERWAVE_USSD",
    "FLUTTERWAVE_BANK_ACCOUNT",
  ]),
});

export async function createOrderAction(
  raw: unknown,
): Promise<Result<PlacedOrder>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }
  // FR-001: block order creation on the server until Supabase confirms the email.
  if (!isEmailVerified(user.emailVerifiedAt)) {
    return { ok: false, error: "Verify your email before placing an order." };
  }

  const parsed = createOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your checkout details.",
    };
  }

  const hdrs = await headers();
  const appUrl = resolveAppOrigin({
    configuredUrl: process.env.NEXT_PUBLIC_APP_URL,
    forwardedProto: hdrs.get("x-forwarded-proto"),
    forwardedHost: hdrs.get("x-forwarded-host"),
    host: hdrs.get("host"),
    origin: hdrs.get("origin"),
  });

  try {
    return await placeOrder(
      {
        userId: user.id,
        ...parsed.data,
        redirectUrl: `${appUrl}/checkout/return`,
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
