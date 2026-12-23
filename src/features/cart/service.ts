import { CART_LIFETIME_MS, MAX_DISH_QUANTITY } from "@/features/cart/constants";
import type {
  CartDishPortionRecord,
  CartDishRecord,
  CartItemSummary,
  CartLineRecord,
  CartProductRecord,
  CartRecord,
  CartSummary,
} from "@/features/cart/types";
import type { Result } from "@/lib/result";
import {
  clearCartByUserId,
  createCartItem,
  deleteCartItem,
  findCartByUserId,
  findOrCreateCart,
  findPublishedDishForCart,
  findPublishedProductForCart,
  touchCart,
  updateCartItemQuantity,
} from "@/server/db/cart-repository";

export type CartStore = {
  findCartByUserId: typeof findCartByUserId;
  findOrCreateCart: typeof findOrCreateCart;
  touchCart: typeof touchCart;
  createCartItem: typeof createCartItem;
  updateCartItemQuantity: typeof updateCartItemQuantity;
  deleteCartItem: typeof deleteCartItem;
  clearCartByUserId?: typeof clearCartByUserId;
  findPublishedDishForCart: typeof findPublishedDishForCart;
  findPublishedProductForCart: typeof findPublishedProductForCart;
};

const defaultStore: CartStore = {
  findCartByUserId,
  findOrCreateCart,
  touchCart,
  createCartItem,
  updateCartItemQuantity,
  deleteCartItem,
  clearCartByUserId,
  findPublishedDishForCart,
  findPublishedProductForCart,
};

export function calculateCartExpiry(now: Date): Date {
  return new Date(now.getTime() + CART_LIFETIME_MS);
}

export function emptyCartSummary(): CartSummary {
  return {
    id: null,
    items: [],
    itemCount: 0,
    subtotalKobo: 0,
    hasCooked: false,
    hasPantry: false,
  };
}

export function toCartSummary(cart: CartRecord): CartSummary {
  const items: CartItemSummary[] = [];

  for (const line of cart.items) {
    if (line.dish && line.portion) {
      items.push({
        id: line.id,
        kind: "dish",
        itemId: line.dish.id,
        name: line.dish.name,
        detail: `${line.portion.label} bowl`,
        quantity: line.quantity,
        unitPriceKobo: line.portion.priceKobo,
        lineTotalKobo: line.portion.priceKobo * line.quantity,
        imageUrl: null,
        portionId: line.portion.id,
        portionLabel: line.portion.label,
        maxQuantity: MAX_DISH_QUANTITY,
        productType: null,
      });
      continue;
    }

    if (line.product) {
      items.push({
        id: line.id,
        kind: "product",
        itemId: line.product.id,
        name: line.product.name,
        detail: `${line.product.brand} · ${line.product.sizeLabel}`,
        quantity: line.quantity,
        unitPriceKobo: line.product.priceKobo,
        lineTotalKobo: line.product.priceKobo * line.quantity,
        imageUrl: line.product.imageUrl,
        portionId: null,
        portionLabel: null,
        maxQuantity: Math.max(0, line.product.stockQuantity),
        productType: line.product.productType,
      });
    }
  }

  return {
    id: cart.id,
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotalKobo: items.reduce((total, item) => total + item.lineTotalKobo, 0),
    // R11: WET products are treated as cooked for routing and COD eligibility.
    hasCooked: items.some(
      (item) => item.kind === "dish" || item.productType === "WET",
    ),
    hasPantry: items.some(
      (item) => item.kind === "product" && item.productType === "DRY",
    ),
  };
}

function isActiveCart(cart: CartRecord, now: Date): boolean {
  return cart.expiresAt.getTime() > now.getTime();
}

export async function getCartSummary(
  userId: string,
  store: CartStore = defaultStore,
  now = new Date(),
): Promise<CartSummary> {
  const cart = await store.findCartByUserId(userId);
  if (!cart || !isActiveCart(cart, now)) {
    return emptyCartSummary();
  }
  return toCartSummary(cart);
}

function buildDishLine(
  id: string,
  dish: CartDishRecord,
  portion: CartDishPortionRecord,
  quantity: number,
): CartLineRecord {
  return {
    id,
    quantity,
    portionId: portion.id,
    portion,
    note: null,
    dish,
    product: null,
  };
}

function buildProductLine(
  id: string,
  product: CartProductRecord,
  quantity: number,
): CartLineRecord {
  return {
    id,
    quantity,
    portionId: null,
    portion: null,
    note: null,
    dish: null,
    product,
  };
}

export async function addDishToCart(
  input: {
    userId: string;
    dishId: string;
    portionId: string;
    quantity: number;
  },
  store: CartStore = defaultStore,
  now = new Date(),
): Promise<Result<CartSummary>> {
  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    return { ok: false, error: "Choose a quantity between 1 and 10." };
  }
  if (input.quantity > MAX_DISH_QUANTITY) {
    return { ok: false, error: "You can add up to 10 of a dish." };
  }

  const dish = await store.findPublishedDishForCart(input.dishId);
  if (!dish) {
    return { ok: false, error: "This dish is not available." };
  }
  if (dish.isSoldOut) {
    return { ok: false, error: "This dish is sold out." };
  }

  const portion = dish.portions.find(
    (item) => item.id === input.portionId && item.priceKobo >= 0,
  );
  if (!portion) {
    return { ok: false, error: "Choose an available bowl size." };
  }

  const cart = await store.findOrCreateCart(
    input.userId,
    now,
    calculateCartExpiry(now),
  );
  const existing = cart.items.find(
    (line) => line.dish?.id === dish.id && line.portion?.id === portion.id,
  );

  const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
  if (nextQuantity > MAX_DISH_QUANTITY) {
    return { ok: false, error: "You can add up to 10 of a dish." };
  }

  let updatedItems: CartLineRecord[];
  if (existing) {
    updatedItems = cart.items.map((line) =>
      line.id === existing.id ? { ...line, quantity: nextQuantity } : line,
    );
    await store.updateCartItemQuantity(existing.id, nextQuantity);
  } else {
    const created = await store.createCartItem({
      cartId: cart.id,
      dishId: dish.id,
      portionId: portion.id,
      quantity: input.quantity,
    });
    updatedItems = [
      ...cart.items,
      buildDishLine(created.id, dish, portion, input.quantity),
    ];
  }

  const expiresAt = calculateCartExpiry(now);
  await store.touchCart(cart.id, expiresAt);

  return {
    ok: true,
    data: toCartSummary({ ...cart, expiresAt, items: updatedItems }),
  };
}

export async function addProductToCart(
  input: { userId: string; productId: string; quantity: number },
  store: CartStore = defaultStore,
  now = new Date(),
): Promise<Result<CartSummary>> {
  if (!Number.isInteger(input.quantity) || input.quantity < 1) {
    return { ok: false, error: "Choose a quantity of at least 1." };
  }

  const product = await store.findPublishedProductForCart(input.productId);
  if (!product) {
    return { ok: false, error: "This product is not available in the Pantry." };
  }
  if (product.stockQuantity < 1) {
    return { ok: false, error: "This product is out of stock." };
  }

  const cart = await store.findOrCreateCart(
    input.userId,
    now,
    calculateCartExpiry(now),
  );
  const existing = cart.items.find((line) => line.product?.id === product.id);
  const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
  if (nextQuantity > product.stockQuantity) {
    return {
      ok: false,
      error: `Only ${product.stockQuantity} left in stock.`,
    };
  }

  let updatedItems: CartLineRecord[];
  if (existing) {
    updatedItems = cart.items.map((line) =>
      line.id === existing.id ? { ...line, quantity: nextQuantity } : line,
    );
    await store.updateCartItemQuantity(existing.id, nextQuantity);
  } else {
    const created = await store.createCartItem({
      cartId: cart.id,
      productId: product.id,
      quantity: input.quantity,
    });
    updatedItems = [
      ...cart.items,
      buildProductLine(created.id, product, input.quantity),
    ];
  }

  const expiresAt = calculateCartExpiry(now);
  await store.touchCart(cart.id, expiresAt);

  return {
    ok: true,
    data: toCartSummary({ ...cart, expiresAt, items: updatedItems }),
  };
}

export async function setCartItemQuantity(
  input: { userId: string; cartItemId: string; quantity: number },
  store: CartStore = defaultStore,
  now = new Date(),
): Promise<Result<CartSummary>> {
  if (!Number.isInteger(input.quantity) || input.quantity < 0) {
    return { ok: false, error: "Choose a valid quantity." };
  }

  const cart = await store.findCartByUserId(input.userId);
  if (!cart || !isActiveCart(cart, now)) {
    return { ok: false, error: "Your cart is empty." };
  }

  const line = cart.items.find((item) => item.id === input.cartItemId);
  if (!line) {
    return { ok: false, error: "This item is no longer in your cart." };
  }

  if (input.quantity === 0) {
    await store.deleteCartItem(line.id);
    const expiresAt = calculateCartExpiry(now);
    await store.touchCart(cart.id, expiresAt);
    return {
      ok: true,
      data: toCartSummary({
        ...cart,
        expiresAt,
        items: cart.items.filter((item) => item.id !== line.id),
      }),
    };
  }

  if (line.dish) {
    if (line.dish.isSoldOut && input.quantity > line.quantity) {
      return { ok: false, error: "This dish is sold out." };
    }
    if (input.quantity > MAX_DISH_QUANTITY) {
      return { ok: false, error: "You can add up to 10 of a dish." };
    }
  }

  if (line.product) {
    if (input.quantity > line.product.stockQuantity) {
      return {
        ok: false,
        error: `Only ${line.product.stockQuantity} left in stock.`,
      };
    }
  }

  await store.updateCartItemQuantity(line.id, input.quantity);
  const expiresAt = calculateCartExpiry(now);
  await store.touchCart(cart.id, expiresAt);

  return {
    ok: true,
    data: toCartSummary({
      ...cart,
      expiresAt,
      items: cart.items.map((item) =>
        item.id === line.id ? { ...item, quantity: input.quantity } : item,
      ),
    }),
  };
}

export async function removeCartItem(
  input: { userId: string; cartItemId: string },
  store: CartStore = defaultStore,
  now = new Date(),
): Promise<Result<CartSummary>> {
  const cart = await store.findCartByUserId(input.userId);
  if (!cart || !isActiveCart(cart, now)) {
    return { ok: false, error: "Your cart is empty." };
  }

  const line = cart.items.find((item) => item.id === input.cartItemId);
  if (!line) {
    return { ok: false, error: "This item is no longer in your cart." };
  }

  await store.deleteCartItem(line.id);
  const expiresAt = calculateCartExpiry(now);
  await store.touchCart(cart.id, expiresAt);

  return {
    ok: true,
    data: toCartSummary({
      ...cart,
      expiresAt,
      items: cart.items.filter((item) => item.id !== line.id),
    }),
  };
}

export async function clearCart(
  input: { userId: string },
  store: CartStore = defaultStore,
  now = new Date(),
): Promise<Result<CartSummary>> {
  const cart = await store.findCartByUserId(input.userId);
  if (!cart) {
    return { ok: true, data: emptyCartSummary() };
  }
  await store.clearCartByUserId?.(input.userId);
  const expiresAt = calculateCartExpiry(now);
  await store.touchCart(cart.id, expiresAt);
  return {
    ok: true,
    data: toCartSummary({ ...cart, expiresAt, items: [] }),
  };
}
