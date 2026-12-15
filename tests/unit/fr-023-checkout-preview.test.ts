import { describe, expect, it, vi } from "vitest";
import type { UserAddressView } from "@/features/addresses/types";
import type { CartItemSummary, CartSummary } from "@/features/cart/types";
import {
  buildCheckoutPreview,
  loadCheckoutPreview,
  type CheckoutStore,
} from "@/features/checkout/service";

const address: UserAddressView = {
  id: "address-1",
  label: "Home",
  area: "Yaba",
  street: "12 Herbert Macaulay Way",
  landmark: null,
  phone: "+2348012345678",
  isDefault: false,
  zoneId: "zone-1",
  createdAt: new Date("2026-12-13T10:00:00.000Z"),
  zone: { id: "zone-1", name: "Mainland", feeKobo: 150_000 },
};

function dishLine(overrides: Partial<CartItemSummary> = {}): CartItemSummary {
  return {
    id: "line-1",
    kind: "dish",
    itemId: "dish-1",
    name: "Jollof rice",
    detail: "2 kg bowl",
    quantity: 2,
    unitPriceKobo: 855_000,
    lineTotalKobo: 1_710_000,
    imageUrl: null,
    portionId: "portion-2",
    portionLabel: "2 kg",
    maxQuantity: 10,
    ...overrides,
  };
}

function productLine(): CartItemSummary {
  return {
    id: "line-2",
    kind: "product",
    itemId: "product-1",
    name: "Plantain chips",
    detail: "Naija Snacks · 150 g",
    quantity: 3,
    unitPriceKobo: 250_000,
    lineTotalKobo: 750_000,
    imageUrl: null,
    portionId: null,
    portionLabel: null,
    maxQuantity: 5,
  };
}

function cartOf(items: CartItemSummary[]): CartSummary {
  const subtotalKobo = items.reduce(
    (total, item) => total + item.lineTotalKobo,
    0,
  );
  return {
    id: "cart-1",
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotalKobo,
    hasCooked: items.some((item) => item.kind === "dish"),
    hasPantry: items.some((item) => item.kind === "product"),
  };
}

describe("FR-026, FR-027, R2 server pricing preview", () => {
  it("FR-026, FR-027 sums mixed lines, adds the zone fee, and totals in kobo", () => {
    const preview = buildCheckoutPreview(
      cartOf([dishLine(), productLine()]),
      address,
    );

    expect(preview.subtotalKobo).toBe(2_460_000);
    expect(preview.cookedSubtotalKobo).toBe(1_710_000);
    expect(preview.pantrySubtotalKobo).toBe(750_000);
    expect(preview.deliveryFeeKobo).toBe(150_000);
    expect(preview.totalKobo).toBe(2_610_000);
    expect(preview.codEligible).toBe(false);
    expect(preview.cookedMinimumMet).toBe(true);
    expect(preview.pantryMinimumMet).toBe(false);
  });

  it("R7 makes delivery free above the combined threshold", () => {
    const preview = buildCheckoutPreview(
      cartOf([dishLine({ quantity: 3, lineTotalKobo: 2_565_000 })]),
      address,
    );

    expect(preview.deliveryFeeKobo).toBe(0);
    expect(preview.freeDelivery).toBe(true);
    expect(preview.totalKobo).toBe(2_565_000);
  });

  it("FR-012 blocks a cooked subtotal below one 1 kg bowl", () => {
    const preview = buildCheckoutPreview(
      cartOf([dishLine({ quantity: 1, lineTotalKobo: 400_000 })]),
      address,
    );

    expect(preview.cookedMinimumMet).toBe(false);
  });

  it("FR-025 allows COD only for an all-cooked order under the cap", () => {
    const preview = buildCheckoutPreview(
      cartOf([dishLine({ quantity: 1, lineTotalKobo: 900_000 })]),
      address,
    );

    expect(preview.codEligible).toBe(true);
    expect(preview.totalKobo).toBe(1_050_000);
  });

  it("FR-025 blocks COD above 5,000,000 kobo", () => {
    const preview = buildCheckoutPreview(
      cartOf([dishLine({ quantity: 10, lineTotalKobo: 5_100_000 })]),
      address,
    );

    expect(preview.codEligible).toBe(false);
  });
});

describe("FR-023 checkout preview loading", () => {
  function store(overrides: Partial<CheckoutStore> = {}): CheckoutStore {
    return {
      getCart: vi.fn(async () => cartOf([dishLine()])),
      findAddress: vi.fn(async () => address),
      ...overrides,
    };
  }

  it("FR-023 rejects an empty cart", async () => {
    const result = await loadCheckoutPreview(
      { userId: "user-1", addressId: address.id },
      store({ getCart: vi.fn(async () => cartOf([])) }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("Your cart is empty.");
  });

  it("FR-023 rejects an address the caller does not own", async () => {
    const result = await loadCheckoutPreview(
      { userId: "user-1", addressId: address.id },
      store({ findAddress: vi.fn(async () => null) }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("Choose a delivery address.");
  });

  it("FR-023 returns the server-computed preview", async () => {
    const result = await loadCheckoutPreview(
      { userId: "user-1", addressId: address.id },
      store(),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.totalKobo).toBe(1_860_000);
      expect(result.data.deliveryFeeKobo).toBe(150_000);
    }
  });
});
