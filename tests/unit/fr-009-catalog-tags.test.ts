import { describe, expect, it, vi } from "vitest";
import {
  getApprovedTagNames,
  getKitchenMenu,
  getPantryCatalog,
  type CatalogStore,
} from "@/features/catalog/service";
import type { DishRecord, ProductRecord } from "@/features/catalog/types";

const dish: DishRecord = {
  id: "dish-1",
  name: "Efo riro",
  description: "Rich spinach stew.",
  ingredients: "Spinach, pepper, palm oil, fish",
  portions: [
    {
      id: "portion-1",
      label: "1 L",
      priceKobo: 450_000,
      sortOrder: 0,
      isActive: true,
    },
    {
      id: "portion-2",
      label: "2.5 L",
      priceKobo: 1_125_000,
      sortOrder: 1,
      isActive: true,
    },
  ],
  isSoldOut: false,
  tags: [
    {
      status: "APPROVED",
      approvedTag: { name: "contains fish", isActive: true },
    },
    {
      status: "PENDING_REVIEW",
      approvedTag: { name: "contains nuts", isActive: true },
    },
    {
      status: "APPROVED",
      approvedTag: { name: "contains dairy", isActive: false },
    },
  ],
};

const product: ProductRecord = {
  id: "product-1",
  name: "Plantain chips",
  brand: "Naija Snacks",
  origin: "Nigeria",
  isImported: false,
  productType: "DRY",
  sizeLabel: "150 g",
  priceKobo: 250_000,
  imageUrl: "https://example.com/chips.jpg",
  altText: "A bag of plantain chips",
  sourcingNote: null,
  shelfLifeNote: null,
  stockQuantity: 5,
  lowStockThreshold: 2,
  categoryName: "Snacks",
  tags: [
    {
      status: "APPROVED",
      approvedTag: { name: "vegan", isActive: true },
    },
  ],
};

function createStore(overrides: Partial<CatalogStore> = {}): CatalogStore {
  return {
    listDishes: vi.fn(async () => [dish]),
    listProducts: vi.fn(async () => [product]),
    ...overrides,
  };
}

describe("FR-009, FR-021, R20 approved tags", () => {
  it("R20 keeps only active approved tags and removes duplicates", () => {
    expect(
      getApprovedTagNames([
        ...dish.tags,
        {
          status: "APPROVED",
          approvedTag: { name: "contains fish", isActive: true },
        },
      ]),
    ).toEqual(["contains fish"]);
  });

  it("FR-009 maps approved dish tags into the kitchen menu", async () => {
    const menu = await getKitchenMenu(createStore());
    expect(menu[0]).toMatchObject({
      name: "Efo riro",
      tags: ["contains fish"],
      portions: [
        expect.objectContaining({ label: "1 L", priceKobo: 450_000 }),
        expect.objectContaining({ label: "2.5 L", priceKobo: 1_125_000 }),
      ],
    });
  });
});

describe("FR-016, FR-017, R11 pantry catalog", () => {
  it("FR-016 maps product fields for the pantry card", async () => {
    const pantry = await getPantryCatalog(createStore());
    expect(pantry[0]).toMatchObject({
      name: "Plantain chips",
      brand: "Naija Snacks",
      origin: "Nigeria",
      sizeLabel: "150 g",
      priceKobo: 250_000,
      imageUrl: "https://example.com/chips.jpg",
      altText: "A bag of plantain chips",
      tags: ["vegan"],
    });
  });

  it("R11 filters WET products out of the Pantry", async () => {
    const pantry = await getPantryCatalog(
      createStore({
        listProducts: vi.fn(async () => [
          product,
          { ...product, id: "product-2", productType: "WET" as const },
        ]),
      }),
    );

    expect(pantry).toHaveLength(1);
    expect(pantry[0]?.id).toBe("product-1");
  });
});
