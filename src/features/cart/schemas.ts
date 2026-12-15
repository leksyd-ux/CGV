import { z } from "zod";

export const addDishToCartSchema = z.object({
  dishId: z.string().uuid("Choose a valid dish."),
  portionId: z.string().uuid("Choose a valid bowl size."),
  quantity: z.number().int().min(1).max(10),
});

export const addProductToCartSchema = z.object({
  productId: z.string().uuid("Choose a valid product."),
  quantity: z.number().int().positive(),
});

export const updateCartItemQuantitySchema = z.object({
  cartItemId: z.string().uuid("Choose a valid cart item."),
  quantity: z.number().int().min(0),
});

export const removeCartItemSchema = z.object({
  cartItemId: z.string().uuid("Choose a valid cart item."),
});

export type AddDishToCartInput = z.infer<typeof addDishToCartSchema>;
export type AddProductToCartInput = z.infer<typeof addProductToCartSchema>;
export type UpdateCartItemQuantityInput = z.infer<
  typeof updateCartItemQuantitySchema
>;
