import { randomUUID } from "node:crypto";
import { ORDER_MINIMUM_KOBO } from "@/config/pricing";
import type { UserAddressView } from "@/features/addresses/types";
import type {
  CartDishRecord,
  CartProductRecord,
  CartSummary,
} from "@/features/cart/types";
import { getCartSummary } from "@/features/cart/service";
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
  markPaymentFailed,
  type CreateHeldOrderInput,
  type CreateHeldOrderResult,
} from "@/server/db/order-repository";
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
]);

export type OrderStore = {
  findUser: (userId: string) => Promise<UserProfileSummary | null>;
  getCart: (userId: string) => Promise<CartSummary>;
  findAddress: (
    userId: string,
    addressId: string,
  ) => Promise<UserAddressView | null>;
  findDish: (dishId: string) => Promise<CartDishRecord | null>;
  findProduct: (productId: string) => Promise<CartProductRecord | null>;
  createHeldOrder: (
    input: CreateHeldOrderInput,
  ) => Promise<CreateHeldOrderResult>;
  markPaymentFailed?: (input: {
    orderId: string;
    reason: string;
    action: "PAYMENT_CHARGE_FAILED" | "PAYMENT_FAILED";
  }) => Promise<boolean>;
};

const defaultStore: OrderStore = {
  findUser: findUserById,
  getCart: getCartSummary,
  findAddress: findUserAddress,
  findDish: findPublishedDishForCart,
  findProduct: findPublishedProductForCart,
  createHeldOrder,
  markPaymentFailed,
};

export type PlaceOrderInput = {
  userId: string;
  addressId: string;
  windowId?: string;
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
  if (!preview.minimumMet) {
    return {
      ok: false,
      error: `Orders start at ${formatKoboAsNaira(ORDER_MINIMUM_KOBO)}.`,
    };
  }
  if (!PAYMENT_METHODS.has(input.paymentMethod)) {
    return { ok: false, error: "Choose a valid payment method." };
  }

  const itemErrors = await Promise.all(
    cart.items.map(async (item) => {
      if (item.kind === "dish") {
        const dish = await store.findDish(item.itemId);
        if (!dish) return "This dish is not available.";
        if (dish.isSoldOut) return "This dish is sold out.";
        return null;
      }
      const product = await store.findProduct(item.itemId);
      if (!product) return "This product is not available.";
      if (product.stockQuantity < item.quantity) {
        return `Only ${product.stockQuantity} left in stock.`;
      }
      return null;
    }),
  );
  const itemError = itemErrors.find((message) => message !== null);
  if (itemError) {
    return { ok: false, error: itemError };
  }

  const orderNumber = `KP-${randomUUID()
    .replace(/-/g, "")
    .slice(0, 12)
    .toUpperCase()}`;
  const txRef = `KP-${randomUUID()}`;
  const holdExpiresAt = new Date(now.getTime() + 15 * 60 * 1000);

  const created = await store.createHeldOrder({
    userId: input.userId,
    addressId: input.addressId,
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
    return { ok: false, error: "Could not create your order. Please try again." };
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
    if (store.markPaymentFailed) {
      await store.markPaymentFailed({
        orderId: created.orderId,
        reason: charge.error,
        action: "PAYMENT_CHARGE_FAILED",
      });
    } else {
      await audit({
        actorType: "SYSTEM",
        action: "PAYMENT_CHARGE_FAILED",
        targetType: "Order",
        targetId: created.orderId,
        after: { reason: charge.error },
      });
    }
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
    },
  };
}
