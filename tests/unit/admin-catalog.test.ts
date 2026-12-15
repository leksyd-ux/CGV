import { describe, expect, it } from "vitest";
import { dishInputSchema, productInputSchema } from "@/features/admin/schemas";
import { parseNairaToKobo } from "@/lib/money";
import {
  canManageAdmin,
  canManageCatalog,
  canManageOperations,
  isOwner,
} from "@/server/auth/roles";

const dishInput = {
  name: "Egusi bowl",
  description: "Melon seed stew with greens.",
  ingredients: "Egusi, spinach, palm oil",
  isPublished: true,
  isSoldOut: false,
  portions: [
    { label: "1 L", priceKobo: 1_000_000, sortOrder: 0 },
    { label: "2.5 L", priceKobo: 2_500_000, sortOrder: 1 },
  ],
};

const productInput = {
  name: "Semovita",
  brand: "Golden Penny",
  origin: "Nigeria",
  isImported: false,
  productType: "DRY" as const,
  categoryName: "Grains and Swallows",
  sizeLabel: "1 kg",
  priceKobo: 320_000,
  imageUrl: "/catalog/placeholder-product.svg",
  altText: "Placeholder image for Semovita",
  stockQuantity: 12,
  lowStockThreshold: 4,
  isPublished: true,
};

describe("FR-017, R11 admin catalog validation", () => {
  it("accepts admin-defined bowl sizes without a fixed kg rule", () => {
    const parsed = dishInputSchema.safeParse(dishInput);
    expect(parsed.success).toBe(true);
  });

  it("rejects duplicate bowl labels regardless of case", () => {
    const parsed = dishInputSchema.safeParse({
      ...dishInput,
      portions: [
        { label: "1 L", priceKobo: 1_000_000 },
        { label: "1 l", priceKobo: 1_100_000 },
      ],
    });
    expect(parsed.success).toBe(false);
  });

  it("requires a shelf-life note before publishing a WET product", () => {
    const withoutNote = productInputSchema.safeParse({
      ...productInput,
      productType: "WET",
    });
    expect(withoutNote.success).toBe(false);

    const withNote = productInputSchema.safeParse({
      ...productInput,
      productType: "WET",
      shelfLifeNote: "Keep refrigerated and eat within 24 hours.",
    });
    expect(withNote.success).toBe(true);
  });
});

describe("R1, R30 money and role helpers", () => {
  it("R1 parses naira text into integer kobo without floats", () => {
    expect(parseNairaToKobo("25,000")).toBe(2_500_000);
    expect(parseNairaToKobo("₦25,000.50")).toBe(2_500_050);
    expect(parseNairaToKobo("25.555")).toBeNull();
    expect(parseNairaToKobo("abc")).toBeNull();
  });

  it("R30 gates catalog and operations by staff role", () => {
    expect(canManageCatalog("WORKER")).toBe(true);
    expect(canManageOperations("WORKER")).toBe(false);
    expect(canManageOperations("SUPERVISOR")).toBe(true);
    expect(canManageAdmin("SUPERVISOR")).toBe(false);
    expect(canManageAdmin("ADMIN")).toBe(true);
    expect(isOwner("ADMIN")).toBe(false);
    expect(isOwner("SUPER_ADMIN")).toBe(true);
    expect(canManageCatalog("CUSTOMER")).toBe(false);
  });
});
