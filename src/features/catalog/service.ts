import type {
  CatalogTagRow,
  DishRecord,
  KitchenDish,
  PantryProduct,
  ProductRecord,
} from "@/features/catalog/types";
import {
  listPublishedDishes,
  listPublishedDryProducts,
} from "@/server/db/catalog-repository";

export type CatalogStore = {
  listDishes: () => Promise<DishRecord[]>;
  listProducts: () => Promise<ProductRecord[]>;
};

const defaultStore: CatalogStore = {
  listDishes: listPublishedDishes,
  listProducts: listPublishedDryProducts,
};

export function getApprovedTagNames(tags: CatalogTagRow[]): string[] {
  // R20: only tags approved by an admin may reach customers.
  const names = tags
    .filter((tag) => tag.status === "APPROVED" && tag.approvedTag?.isActive)
    .map((tag) => tag.approvedTag?.name)
    .filter((name): name is string => Boolean(name));

  return Array.from(new Set(names));
}

function toKitchenDish(record: DishRecord): KitchenDish {
  return { ...record, tags: getApprovedTagNames(record.tags) };
}

function toPantryProduct(record: ProductRecord): PantryProduct {
  return { ...record, tags: getApprovedTagNames(record.tags) };
}

export async function getKitchenMenu(
  store: CatalogStore = defaultStore,
): Promise<KitchenDish[]> {
  const dishes = await store.listDishes();
  return dishes.map(toKitchenDish);
}

export async function getPantryCatalog(
  store: CatalogStore = defaultStore,
): Promise<PantryProduct[]> {
  const products = await store.listProducts();
  // R11: never surface a WET product in the Pantry.
  return products
    .filter((product) => product.productType === "DRY")
    .map(toPantryProduct);
}
