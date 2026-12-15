import type { AdminDish, AdminProduct } from "@/features/admin/catalog-types";
import type { DishInput, ProductInput } from "@/features/admin/schemas";
import {
  createDishWithPortions,
  createProduct,
  findAdminDishById,
  findAdminProductById,
  listAdminDishes,
  listAdminProducts,
  updateDishWithPortions,
  updateProduct,
} from "@/server/db/admin-catalog-repository";

export type AdminCatalog = {
  dishes: AdminDish[];
  products: AdminProduct[];
};

export async function getAdminCatalog(): Promise<AdminCatalog> {
  const [dishes, products] = await Promise.all([
    listAdminDishes(),
    listAdminProducts(),
  ]);
  return { dishes, products };
}

export async function getAdminDish(id: string): Promise<AdminDish | null> {
  return findAdminDishById(id);
}

export async function getAdminProduct(
  id: string,
): Promise<AdminProduct | null> {
  return findAdminProductById(id);
}

export async function saveAdminDish(
  input: DishInput,
  actorId: string,
  dishId?: string,
): Promise<{ id: string }> {
  if (dishId) {
    return updateDishWithPortions(dishId, input, actorId);
  }
  return createDishWithPortions(input, actorId);
}

export async function saveAdminProduct(
  input: ProductInput,
  actorId: string,
  productId?: string,
): Promise<{ id: string }> {
  if (productId) {
    return updateProduct(productId, input, actorId);
  }
  return createProduct(input, actorId);
}
