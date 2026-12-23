import { randomUUID } from "crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  addDishToCart,
  addProductToCart,
  removeCartItem,
  setCartItemQuantity,
} from "@/features/cart/service";
import { db } from "@/server/db/client";

const createdUserIds: string[] = [];
const createdDishIds: string[] = [];
const createdProductIds: string[] = [];
const createdCategoryIds: string[] = [];

describe("FR-022 cart persistence and FR-010 quantity limits", () => {
  afterEach(async () => {
    await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await db.dish.deleteMany({ where: { id: { in: createdDishIds } } });
    await db.product.deleteMany({ where: { id: { in: createdProductIds } } });
    await db.category.deleteMany({ where: { id: { in: createdCategoryIds } } });
    createdUserIds.length = 0;
    createdDishIds.length = 0;
    createdProductIds.length = 0;
    createdCategoryIds.length = 0;
  });

  it("FR-022, FR-010, A-30 stores and merges a mixed cart for 30 days", async () => {
    const user = await db.user.create({
      data: {
        displayId: randomUUID().replace(/-/g, "").slice(0, 12),
        supabaseUid: randomUUID(),
        email: `cart-${randomUUID()}@example.com`,
      },
      select: { id: true },
    });
    createdUserIds.push(user.id);

    const dish = await db.dish.create({
      data: {
        name: `Test stew ${randomUUID()}`,
        description: "Test description",
        ingredients: "Test ingredients",
        price1KgKobo: 450_000,
        price2KgKobo: 855_000,
        isPublished: true,
        portions: {
          create: [
            { label: "1 L", priceKobo: 450_000, sortOrder: 0 },
            { label: "2.5 L", priceKobo: 855_000, sortOrder: 1 },
          ],
        },
      },
      select: {
        id: true,
        portions: { select: { id: true, label: true } },
      },
    });
    createdDishIds.push(dish.id);
    const twoAndHalf = dish.portions.find(
      (portion) => portion.label === "2.5 L",
    );
    if (!twoAndHalf) throw new Error("Missing test portion.");

    const category = await db.category.create({
      data: { name: `Test snacks ${randomUUID()}`, productType: "DRY" },
      select: { id: true },
    });
    createdCategoryIds.push(category.id);

    const product = await db.product.create({
      data: {
        name: `Test chips ${randomUUID()}`,
        brand: "Test brand",
        origin: "Nigeria",
        isImported: false,
        productType: "DRY",
        categoryId: category.id,
        sizeLabel: "150 g",
        priceKobo: 250_000,
        imageUrl: "https://example.com/test.jpg",
        altText: "Test product image",
        stockQuantity: 5,
        isPublished: true,
      },
      select: { id: true },
    });
    createdProductIds.push(product.id);

    const now = new Date("2026-12-12T10:00:00.000Z");

    const first = await addDishToCart(
      {
        userId: user.id,
        dishId: dish.id,
        portionId: twoAndHalf.id,
        quantity: 2,
      },
      undefined,
      now,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.itemCount).toBe(2);
    expect(first.data.subtotalKobo).toBe(1_710_000);

    const merged = await addDishToCart(
      {
        userId: user.id,
        dishId: dish.id,
        portionId: twoAndHalf.id,
        quantity: 3,
      },
      undefined,
      now,
    );
    expect(merged.ok).toBe(true);
    if (!merged.ok) return;
    expect(merged.data.items).toHaveLength(1);
    expect(merged.data.itemCount).toBe(5);

    const cartRow = await db.cart.findUnique({
      where: { userId: user.id },
      select: {
        expiresAt: true,
        items: {
          select: {
            quantity: true,
            dishId: true,
            productId: true,
            portionId: true,
          },
        },
      },
    });
    expect(cartRow?.expiresAt.toISOString()).toBe("2027-01-11T10:00:00.000Z");
    expect(cartRow?.items).toHaveLength(1);
    expect(cartRow?.items[0]?.quantity).toBe(5);
    expect(cartRow?.items[0]?.dishId).toBe(dish.id);
    expect(cartRow?.items[0]?.portionId).toBe(twoAndHalf.id);

    const withProduct = await addProductToCart(
      { userId: user.id, productId: product.id, quantity: 2 },
      undefined,
      now,
    );
    expect(withProduct.ok).toBe(true);
    if (!withProduct.ok) return;
    expect(withProduct.data.hasPantry).toBe(true);
    expect(withProduct.data.itemCount).toBe(7);
    expect(withProduct.data.subtotalKobo).toBe(855_000 * 5 + 500_000);

    const productLine = withProduct.data.items.find(
      (item) => item.kind === "product",
    );
    expect(productLine).toBeDefined();
    if (!productLine) return;

    const increased = await setCartItemQuantity(
      {
        userId: user.id,
        cartItemId: productLine.id,
        quantity: 4,
      },
      undefined,
      now,
    );
    expect(increased.ok).toBe(true);
    if (increased.ok) {
      expect(increased.data.itemCount).toBe(9);
    }

    const tooMany = await setCartItemQuantity(
      {
        userId: user.id,
        cartItemId: productLine.id,
        quantity: 6,
      },
      undefined,
      now,
    );
    expect(tooMany.ok).toBe(false);

    const removed = await removeCartItem(
      { userId: user.id, cartItemId: productLine.id },
      undefined,
      now,
    );
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(removed.data.items).toHaveLength(1);
    expect(removed.data.itemCount).toBe(5);
  });
});
