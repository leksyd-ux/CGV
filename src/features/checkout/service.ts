import type { UserAddressView } from "@/features/addresses/types";
import type { CartSummary } from "@/features/cart/types";
import { getCartSummary } from "@/features/cart/service";
import {
  isCodEligible,
  meetsCookedMinimum,
  meetsPantryMinimum,
  resolveDeliveryFeeKobo,
} from "@/features/checkout/pricing";
import type { CheckoutPreview } from "@/features/checkout/types";
import type { Result } from "@/lib/result";
import { findUserAddress } from "@/server/db/address-repository";

/** Server-only pricing preview. No order is created and no payment is taken. */
export function buildCheckoutPreview(
  cart: CartSummary,
  address: UserAddressView,
): CheckoutPreview {
  const cookedSubtotalKobo = cart.items
    .filter((item) => item.kind === "dish")
    .reduce((total, item) => total + item.lineTotalKobo, 0);
  const pantrySubtotalKobo = cart.items
    .filter((item) => item.kind === "product")
    .reduce((total, item) => total + item.lineTotalKobo, 0);

  const deliveryFeeKobo = resolveDeliveryFeeKobo({
    zoneFeeKobo: address.zone.feeKobo,
    combinedSubtotalKobo: cart.subtotalKobo,
  });
  const totalKobo = cart.subtotalKobo + deliveryFeeKobo;

  return {
    items: cart.items,
    itemCount: cart.itemCount,
    subtotalKobo: cart.subtotalKobo,
    cookedSubtotalKobo,
    pantrySubtotalKobo,
    deliveryFeeKobo,
    totalKobo,
    hasCooked: cart.hasCooked,
    hasPantry: cart.hasPantry,
    codEligible: isCodEligible({
      hasCooked: cart.hasCooked,
      hasPantry: cart.hasPantry,
      totalKobo,
    }),
    cookedMinimumMet: !cart.hasCooked || meetsCookedMinimum(cookedSubtotalKobo),
    pantryMinimumMet: !cart.hasPantry || meetsPantryMinimum(pantrySubtotalKobo),
    freeDelivery: deliveryFeeKobo === 0,
  };
}

export type CheckoutStore = {
  getCart: (userId: string) => Promise<CartSummary>;
  findAddress: (
    userId: string,
    addressId: string,
  ) => Promise<UserAddressView | null>;
};

const defaultStore: CheckoutStore = {
  getCart: getCartSummary,
  findAddress: findUserAddress,
};

export async function loadCheckoutPreview(
  input: { userId: string; addressId: string },
  store: CheckoutStore = defaultStore,
): Promise<Result<CheckoutPreview>> {
  const [cart, address] = await Promise.all([
    store.getCart(input.userId),
    store.findAddress(input.userId, input.addressId),
  ]);

  if (cart.items.length === 0) {
    return { ok: false, error: "Your cart is empty." };
  }
  if (!address) {
    return { ok: false, error: "Choose a delivery address." };
  }

  return { ok: true, data: buildCheckoutPreview(cart, address) };
}
