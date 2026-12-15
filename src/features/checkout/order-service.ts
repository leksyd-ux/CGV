import { randomUUID } from "node:crypto";
import { PANTRY_MINIMUM_KOBO } from "@/config/pricing";
import type { UserAddressView } from "@/features/addresses/types";
import type {
  CartDishRecord,
  CartProductRecord,
  CartSummary,
} from "@/features/cart/types";
import { getCartSummary } from "@/features/cart/service";
import { getNextDeliveryDate } from "@/lib/lagos-delivery";
import { formatKoboAsNaira } from "@/lib/money";
import type { Result } from "@/lib/result";
import type { PaymentMethodKey, PlacedOrder } from "@/features/checkout/types";
import { buildCheckoutPreview } from "@/features/checkout/service";
import { writeAuditBestEffort } from "@/server/audit/write";
import {
  findPublishedDishForCart,
  findPublishedProductForCart,
} from "@/server/db/cart-repository";
import { findUserAddress } from "@/server/db/address-repository";
import {
  createHeldOrder,
  type CreateHeldOrderInput,
  type CreateHeldOrderResult,
} from "@/server/db/order-repository";
import { findWindowForZone } from "@/server/db/delivery-repository";
import {
  findUserById,
  type UserProfileSummary,
} from "@/server/db/user-repository";
import type { FlutterwaveGateway } from "@/server/payments/flutterwave/gateway";

const PAYMENT_METHODS = new Set<PaymentMethodKey>([
  "FLUTTERWAVE_CARD",
  "FLUTTERWAVE_TRANSFER",
  "FLUTTERWAVE_USSD",
  "FLUTTERWAVE_BANK_ACCOUNT",
  "CASH_ON_DELIVERY",
]);

export type OrderStore = {
  findUser: (userId: string) => Promise<UserProfileSummary | null>;
  getCart: (userId: string) => Promise<CartSummary>;
  findAddress: (
    userId: string,
    addressId: string,
  ) => Promise<UserAddressView | null>;
  findWindow: (
    windowId: string,
    zoneId: string,
  ) => Promise<{ id: string; label: string } | null>;
  findDish: (dishId: string) => Promise<CartDishRecord | null>;
  findProduct: (productId: string) => Promise<CartProductRecord | null>;
  createHeldOrder: (
    input: CreateHeldOrderInput,
  ) => Promise<CreateHeldOrderResult>;
};

const defaultStore: OrderStore = {
  findUser: findUserById,
  getCart: getCartSummary,
  findAddress: findUserAddress,
  findWindow: (windowId, zoneId) => findWindowForZone({ windowId, zoneId }),
  findDish: findPublishedDishForCart,
  findProduct: findPublishedProductForCart,
  createHeldOrder,
};

export type PlaceOrderInput = {
  userId: string;
  addressId: string;
  windowId: string;
  paymentMethod: PaymentMethodKey;
  redirectUrl: string;
};

export async function placeOrder(
  input: PlaceOrderInput,
  deps: {
    store?: OrderStore;
    gateway: FlutterwaveGateway;
    now?: Date;
    audit?: typeof writeAuditBestEffort;
  },
): Promise<Result<PlacedOrder>> {
  const store = deps.store ?? defaultStore;
  const now = deps.now ?? new Date();
  const audit = deps.audit ?? writeAuditBestEffort;

  const user = await store.findUser(input.userId);
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }
  if (!user.phone || !user.phoneVerifiedAt) {
    return {
      ok: false,
      error: "Verify your phone number before paying.",
    };
  }
  if (!user.email) {
    return {
      ok: false,
      error: "Add an email to your account before paying.",
    };
  }

  const cart = await store.getCart(input.userId);
  if (cart.items.length === 0) {
    return { ok: false, error: "Your cart is empty." };
  }

  const address = await store.findAddress(input.userId, input.addressId);
  if (!address) {
    return { ok: false, error: "Choose a delivery address." };
  }

  const preview = buildCheckoutPreview(cart, address);
  if (!preview.cookedMinimumMet) {
    return {
      ok: false,
      error: "Cooked orders start at one 1 kg bowl.",
    };
  }
  if (!preview.pantryMinimumMet) {
    return {
      ok: false,
      error: `Pantry orders start at ${formatKoboAsNaira(PANTRY_MINIMUM_KOBO)}.`,
    };
  }
  if (!PAYMENT_METHODS.has(input.paymentMethod)) {
    return { ok: false, error: "Choose a valid payment method." };
  }
  if (input.paymentMethod === "CASH_ON_DELIVERY" && !preview.codEligible) {
    return {
      ok: false,
      error: "Cash on delivery is not available for this order.",
    };
  }

  const delivery = getNextDeliveryDate(now);
  const window = await store.findWindow(input.windowId, address.zoneId);
  if (!window) {
    return { ok: false, error: "Choose a delivery slot." };
  }

  for (const item of cart.items) {
    if (item.kind === "dish") {
      const dish = await store.findDish(item.itemId);
      if (!dish) {
        return { ok: false, error: "This dish is not available." };
      }
      if (dish.isSoldOut) {
        return { ok: false, error: "This dish is sold out." };
      }
    } else {
      const product = await store.findProduct(item.itemId);
      if (!product) {
        return { ok: false, error: "This product is not available." };
      }
      if (product.stockQuantity < item.quantity) {
        return {
          ok: false,
          error: `Only ${product.stockQuantity} left in stock.`,
        };
      }
    }
  }

  const online = input.paymentMethod !== "CASH_ON_DELIVERY";
  const orderNumber = `KP-${randomUUID()
    .replace(/-/g, "")
    .slice(0, 12)
    .toUpperCase()}`;
  const txRef = online ? `KP-${randomUUID()}` : null;
  const holdExpiresAt = new Date(now.getTime() + 15 * 60 * 1000);

  const created = await store.createHeldOrder({
    userId: input.userId,
    addressId: input.addressId,
    windowId: input.windowId,
    scheduledDate: delivery.date,
    orderNumber,
    txRef,
    paymentMethod: input.paymentMethod,
    holdExpiresAt,
    items: cart.items,
    subtotalKobo: preview.subtotalKobo,
    cookedSubtotalKobo: preview.cookedSubtotalKobo,
    pantrySubtotalKobo: preview.pantrySubtotalKobo,
    deliveryFeeKobo: preview.deliveryFeeKobo,
    totalKobo: preview.totalKobo,
  });

  if (!created.ok) {
    return {
      ok: false,
      error: "This delivery slot is full. Choose another slot.",
    };
  }

  if (!online) {
    return {
      ok: true,
      data: {
        orderId: created.orderId,
        orderNumber,
        totalKobo: preview.totalKobo,
        paymentMethod: input.paymentMethod,
        paymentLink: null,
        requiresAdminAcceptance: true,
      },
    };
  }

  if (!txRef) {
    return { ok: false, error: "Could not start the payment." };
  }

  const charge = await deps.gateway.createCharge({
    txRef,
    amountKobo: preview.totalKobo,
    currency: "NGN",
    customerEmail: user.email,
    customerName: user.name ?? undefined,
    redirectUrl: input.redirectUrl,
  });

  if (!charge.ok) {
    await audit({
      actorType: "SYSTEM",
      action: "PAYMENT_CHARGE_FAILED",
      targetType: "Order",
      targetId: created.orderId,
      after: { reason: charge.error },
    });
    return { ok: false, error: charge.error };
  }

  await audit({
    actorType: "SYSTEM",
    action: "PAYMENT_CHARGE_INITIATED",
    targetType: "Order",
    targetId: created.orderId,
    after: { amountKobo: preview.totalKobo },
  });

  return {
    ok: true,
    data: {
      orderId: created.orderId,
      orderNumber,
      totalKobo: preview.totalKobo,
      paymentMethod: input.paymentMethod,
      paymentLink: charge.data.paymentLink,
      requiresAdminAcceptance: false,
    },
  };
}
