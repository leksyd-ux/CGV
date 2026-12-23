"use server";

import {
  addDishToCartSchema,
  addProductToCartSchema,
  removeCartItemSchema,
  updateCartItemQuantitySchema,
} from "@/features/cart/schemas";
import {
  addDishToCart,
  addProductToCart,
  clearCart,
  removeCartItem,
  setCartItemQuantity,
} from "@/features/cart/service";
import type { CartSummary } from "@/features/cart/types";
import type { Result } from "@/lib/result";
import { writeAuditBestEffort } from "@/server/audit/write";
import { getCurrentUserSession } from "@/server/auth/session";
import { logger } from "@/server/logger";

async function getUserId(): Promise<string | null> {
  const user = await getCurrentUserSession();
  return user?.id ?? null;
}

function logFailure(action: string, error: unknown): void {
  logger.error("cart.action.failed", {
    action,
    reason: error instanceof Error ? error.message : "unknown",
  });
}

export async function addDishToCartAction(
  raw: unknown,
): Promise<Result<CartSummary>> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Please sign in to continue." };

  const parsed = addDishToCartSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid bowl size and quantity." };
  }

  try {
    const result = await addDishToCart({ userId, ...parsed.data });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: userId,
        action: "CART_ITEM_ADDED",
        targetType: "Cart",
        targetId: result.data.id ?? "none",
        after: {
          dishId: parsed.data.dishId,
          portionId: parsed.data.portionId,
          quantity: parsed.data.quantity,
          itemCount: result.data.itemCount,
        },
      });
    }
    return result;
  } catch (error) {
    logFailure("add_dish", error);
    return { ok: false, error: "Could not add this dish. Please try again." };
  }
}

export async function addProductToCartAction(
  raw: unknown,
): Promise<Result<CartSummary>> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Please sign in to continue." };

  const parsed = addProductToCartSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid quantity." };
  }

  try {
    const result = await addProductToCart({ userId, ...parsed.data });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: userId,
        action: "CART_ITEM_ADDED",
        targetType: "Cart",
        targetId: result.data.id ?? "none",
        after: {
          productId: parsed.data.productId,
          quantity: parsed.data.quantity,
          itemCount: result.data.itemCount,
        },
      });
    }
    return result;
  } catch (error) {
    logFailure("add_product", error);
    return {
      ok: false,
      error: "Could not add this product. Please try again.",
    };
  }
}

export async function updateCartItemQuantityAction(
  raw: unknown,
): Promise<Result<CartSummary>> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Please sign in to continue." };

  const parsed = updateCartItemQuantitySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid quantity." };
  }

  try {
    const result = await setCartItemQuantity({ userId, ...parsed.data });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: userId,
        action: "CART_ITEM_UPDATED",
        targetType: "Cart",
        targetId: result.data.id ?? "none",
        after: {
          cartItemId: parsed.data.cartItemId,
          quantity: parsed.data.quantity,
          itemCount: result.data.itemCount,
        },
      });
    }
    return result;
  } catch (error) {
    logFailure("update_quantity", error);
    return {
      ok: false,
      error: "Could not update your cart. Please try again.",
    };
  }
}

export async function removeCartItemAction(
  raw: unknown,
): Promise<Result<CartSummary>> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Please sign in to continue." };

  const parsed = removeCartItemSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid cart item." };
  }

  try {
    const result = await removeCartItem({ userId, ...parsed.data });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: userId,
        action: "CART_ITEM_REMOVED",
        targetType: "Cart",
        targetId: result.data.id ?? "none",
        after: {
          cartItemId: parsed.data.cartItemId,
          itemCount: result.data.itemCount,
        },
      });
    }
    return result;
  } catch (error) {
    logFailure("remove_item", error);
    return {
      ok: false,
      error: "Could not remove this item. Please try again.",
    };
  }
}

export async function clearCartAction(): Promise<Result<CartSummary>> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Please sign in to continue." };
  try {
    const result = await clearCart({ userId });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: userId,
        action: "CART_CLEARED",
        targetType: "Cart",
        targetId: result.data.id ?? "none",
      });
    }
    return result;
  } catch (error) {
    logFailure("clear", error);
    return { ok: false, error: "Could not clear your cart. Please try again." };
  }
}
