import { describe, expect, it, vi } from "vitest";
import { MAX_DISH_QUANTITY } from "@/features/cart/constants";
import {
  addDishToCart,
  addProductToCart,
  calculateCartExpiry,
  toCartSummary,
  type CartStore,
} from "@/features/cart/service";
import type {
  CartDishRecord,
  CartProductRecord,
  CartRecord,
} from "@/features/cart/types";

const dish: CartDishRecord = {
  id: "dish-1",
  name: "Jollof rice",
  isSoldOut: false,
  portions: [
    { id: "portion-1", label: "1 L", priceKobo: 450_000 },
    { id: "portion-2", label: "2.5 L", priceKobo: 855_000 },
  ],
};

const product: CartProductRecord = {
  id: "product-1",
  name: "Plantain chips",
  brand: "Naija Snacks",
  sizeLabel: "150 g",
  priceKobo: 250_000,
  imageUrl: "https://example.com/chips.jpg",
  stockQuantity: 5,
  productType: "DRY",
};

function createStore(overrides: Partial<CartStore> = {}): CartStore {
  return {
    findCartByUserId: vi.fn(async () => null),
    findOrCreateCart: vi.fn(async (_userId, _now, expiresAt) => ({
      id: "cart-1",
      expiresAt,
      items: [],
    })),
    touchCart: vi.fn(async () => undefined),
    createCartItem: vi.fn(async () => ({ id: "line-1" })),
    updateCartItemQuantity: vi.fn(async () => undefined),
    deleteCartItem: vi.fn(async () => undefined),
    findPublishedDishForCart: vi.fn(async () => dish),
    findPublishedProductForCart: vi.fn(async () => product),
    ...overrides,
  };
}

describe("FR-022, FR-010, FR-013 cart rules", () => {
  it("FR-022, R1 sums a mixed cart in integer kobo", () => {
    const cart: CartRecord = {
      id: "cart-1",
      expiresAt: new Date("2027-01-01T00:00:00.000Z"),
      items: [
        {
          id: "line-1",
          quantity: 2,
          portionId: "portion-2",
          portion: dish.portions[1],
          note: null,
          dish,
          product: null,
        },
        {
          id: "line-2",
          quantity: 3,
          portionId: null,
          portion: null,
          note: null,
          dish: null,
          product,
        },
      ],
    };

    const summary = toCartSummary(cart);

    expect(summary.itemCount).toBe(5);
    expect(summary.subtotalKobo).toBe(855_000 * 2 + 250_000 * 3);
    expect(summary.items[0]).toMatchObject({
      kind: "dish",
      detail: "2.5 L bowl",
      unitPriceKobo: 855_000,
      lineTotalKobo: 1_710_000,
      maxQuantity: MAX_DISH_QUANTITY,
    });
    expect(summary.items[1]).toMatchObject({
      kind: "product",
      detail: "Naija Snacks · 150 g",
      unitPriceKobo: 250_000,
      lineTotalKobo: 750_000,
      maxQuantity: 5,
    });
    expect(summary.hasCooked).toBe(true);
    expect(summary.hasPantry).toBe(true);
  });

  it("FR-022, A-30 sets the cart lifetime to 30 days", () => {
    const now = new Date("2026-12-12T10:00:00.000Z");
    expect(calculateCartExpiry(now).toISOString()).toBe(
      "2027-01-11T10:00:00.000Z",
    );
  });

  it("FR-010 rejects more than 10 of the same dish", async () => {
    const store = createStore();
    const result = await addDishToCart(
      {
        userId: "user-1",
        dishId: dish.id,
        portionId: "portion-1",
        quantity: MAX_DISH_QUANTITY + 1,
      },
      store,
    );

    expect(result.ok).toBe(false);
    expect(store.createCartItem).not.toHaveBeenCalled();
  });

  it("FR-013 rejects a sold-out dish", async () => {
    const store = createStore({
      findPublishedDishForCart: vi.fn(async () => ({
        ...dish,
        isSoldOut: true,
      })),
    });

    const result = await addDishToCart(
      {
        userId: "user-1",
        dishId: dish.id,
        portionId: "portion-1",
        quantity: 1,
      },
      store,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("This dish is sold out.");
    expect(store.createCartItem).not.toHaveBeenCalled();
  });

  it("FR-019, FR-022 rejects pantry quantities above available stock", async () => {
    const store = createStore();
    const result = await addProductToCart(
      { userId: "user-1", productId: product.id, quantity: 6 },
      store,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("Only 5 left in stock.");
    expect(store.createCartItem).not.toHaveBeenCalled();
  });

  it("R11 allows a WET product in cart and marks it as cooked-side", async () => {
    const store = createStore({
      findPublishedProductForCart: vi.fn(async () => ({
        ...product,
        productType: "WET" as const,
      })),
    });

    const result = await addProductToCart(
      { userId: "user-1", productId: product.id, quantity: 1 },
      store,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.hasCooked).toBe(true);
      expect(result.data.hasPantry).toBe(false);
      expect(result.data.items[0]?.productType).toBe("WET");
    }
  });
});
