import type { DishRecord, ProductRecord } from "@/features/catalog/types";
import { db } from "@/server/db/client";

const tagSelect = {
  status: true,
  approvedTag: {
    select: {
      name: true,
      isActive: true,
    },
  },
} as const;

const dishSelect = {
  id: true,
  name: true,
  description: true,
  ingredients: true,
  imageUrl: true,
  altText: true,
  isSoldOut: true,
  portions: {
    where: { isActive: true },
    select: {
      id: true,
      label: true,
      priceKobo: true,
      sortOrder: true,
      isActive: true,
    },
    orderBy: { sortOrder: "asc" },
  },
  tags: { select: tagSelect },
} as const;

const productSelect = {
  id: true,
  name: true,
  brand: true,
  origin: true,
  isImported: true,
  productType: true,
  sizeLabel: true,
  priceKobo: true,
  imageUrl: true,
  altText: true,
  sourcingNote: true,
  shelfLifeNote: true,
  stockQuantity: true,
  lowStockThreshold: true,
  tags: { select: tagSelect },
  category: { select: { name: true } },
} as const;

export async function listPublishedDishes(): Promise<DishRecord[]> {
  return db.dish.findMany({
    where: { isPublished: true },
    select: dishSelect,
    orderBy: { name: "asc" },
  });
}

export async function listPublishedDryProducts(): Promise<ProductRecord[]> {
  const products = await db.product.findMany({
    // R11: the Pantry shows DRY products only.
    where: { isPublished: true, productType: "DRY" },
    select: productSelect,
    orderBy: { name: "asc" },
  });

  return products.map(({ category, ...product }) => ({
    ...product,
    categoryName: category.name,
  }));
}
