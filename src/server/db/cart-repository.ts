import type { Prisma } from "@prisma/client";
import type {
  CartDishRecord,
  CartProductRecord,
  CartRecord,
} from "@/features/cart/types";
import { db } from "@/server/db/client";

type CartClient = Pick<Prisma.TransactionClient, "cart">;

const cartLineSelect = {
  id: true,
  quantity: true,
  portionId: true,
  note: true,
  portion: {
    select: {
      id: true,
      label: true,
      priceKobo: true,
    },
  },
  dish: {
    select: {
      id: true,
      name: true,
      isSoldOut: true,
      portions: {
        where: { isActive: true },
        select: {
          id: true,
          label: true,
          priceKobo: true,
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  },
  product: {
    select: {
      id: true,
      name: true,
      brand: true,
      sizeLabel: true,
      priceKobo: true,
      imageUrl: true,
      stockQuantity: true,
      productType: true,
    },
  },
} as const;

const cartSelect = {
  id: true,
  expiresAt: true,
  items: {
    select: cartLineSelect,
    orderBy: { id: "asc" },
  },
} as const;

function toCartRecord(
  cart: Prisma.CartGetPayload<{ select: typeof cartSelect }>,
): CartRecord {
  return {
    id: cart.id,
    expiresAt: cart.expiresAt,
    items: cart.items.map((item) => ({
      ...item,
      dish: item.dish satisfies CartDishRecord | null,
      product: item.product satisfies CartProductRecord | null,
    })),
  };
}

async function findCartWithClient(
  client: CartClient,
  userId: string,
): Promise<CartRecord | null> {
  const cart = await client.cart.findUnique({
    where: { userId },
    select: cartSelect,
  });
  return cart ? toCartRecord(cart) : null;
}

export async function findCartByUserId(
  userId: string,
): Promise<CartRecord | null> {
  return findCartWithClient(db, userId);
}

export async function findOrCreateCart(
  userId: string,
  now: Date,
  expiresAt: Date,
): Promise<CartRecord> {
  return db.$transaction(async (tx) => {
    const existing = await findCartWithClient(tx, userId);
    if (!existing) {
      const created = await tx.cart.create({
        data: { userId, expiresAt },
        select: { id: true, expiresAt: true },
      });
      return { ...created, items: [] };
    }

    if (existing.expiresAt.getTime() <= now.getTime()) {
      // FR-022, A-30: an expired cart starts empty and gets a fresh lifetime.
      await tx.cartItem.deleteMany({ where: { cartId: existing.id } });
      await tx.cart.update({
        where: { id: existing.id },
        data: { expiresAt },
      });
      return { ...existing, expiresAt, items: [] };
    }

    return existing;
  });
}

export async function touchCart(
  cartId: string,
  expiresAt: Date,
): Promise<void> {
  await db.cart.update({
    where: { id: cartId },
    data: { expiresAt },
  });
}

export async function createCartItem(input: {
  cartId: string;
  dishId?: string;
  productId?: string;
  portionId?: string;
  quantity: number;
}): Promise<{ id: string }> {
  return db.cartItem.create({
    data: {
      cartId: input.cartId,
      dishId: input.dishId ?? null,
      productId: input.productId ?? null,
      portionId: input.portionId ?? null,
      quantity: input.quantity,
    },
    select: { id: true },
  });
}

export async function updateCartItemQuantity(
  cartItemId: string,
  quantity: number,
): Promise<void> {
  await db.cartItem.update({
    where: { id: cartItemId },
    data: { quantity },
  });
}

export async function deleteCartItem(cartItemId: string): Promise<void> {
  await db.cartItem.delete({ where: { id: cartItemId } });
}

export async function findPublishedDishForCart(
  dishId: string,
): Promise<CartDishRecord | null> {
  return db.dish.findFirst({
    where: { id: dishId, isPublished: true },
    select: {
      id: true,
      name: true,
      isSoldOut: true,
      portions: {
        where: { isActive: true },
        select: {
          id: true,
          label: true,
          priceKobo: true,
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
}

export async function findPublishedProductForCart(
  productId: string,
): Promise<CartProductRecord | null> {
  return db.product.findFirst({
    where: { id: productId, isPublished: true },
    select: {
      id: true,
      name: true,
      brand: true,
      sizeLabel: true,
      priceKobo: true,
      imageUrl: true,
      stockQuantity: true,
      productType: true,
    },
  });
}

export async function clearCartByUserId(userId: string): Promise<void> {
  const cart = await db.cart.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!cart) return;
  await db.cartItem.deleteMany({ where: { cartId: cart.id } });
}
