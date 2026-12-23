"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import {
  addDishToCartAction,
  addProductToCartAction,
  clearCartAction,
  removeCartItemAction,
  updateCartItemQuantityAction,
} from "@/features/cart/actions";
import type { CartSummary } from "@/features/cart/types";
import type { Result } from "@/lib/result";

export type CartNotice = { tone: "success" | "error"; message: string };

type CartContextValue = {
  cart: CartSummary;
  pending: boolean;
  notice: CartNotice | null;
  lastAddedId: string | null;
  addDish: (dishId: string, portionId: string, quantity: number) => void;
  addProduct: (productId: string) => void;
  setQuantity: (cartItemId: string, quantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  clearNotice: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const ADDED_FEEDBACK_MS = 2200;

type CartProviderProps = {
  initialCart: CartSummary;
  children: ReactNode;
};

export function CartProvider({ initialCart, children }: CartProviderProps) {
  const [cart, setCart] = useState(initialCart);
  const [notice, setNotice] = useState<CartNotice | null>(null);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
    };
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const runAction = useCallback(
    (
      action: () => Promise<Result<CartSummary>>,
      successMessage: string,
      options: { addedId?: string; announce?: "toast" | "card" } = {},
    ) => {
      setNotice(null);
      startTransition(async () => {
        const result = await action();
        if (!result.ok) {
          setNotice({ tone: "error", message: result.error });
          return;
        }

        setCart(result.data);
        if (options.announce === "toast" || !options.addedId) {
          setNotice({ tone: "success", message: successMessage });
        }

        if (options.addedId) {
          setLastAddedId(options.addedId);
          if (addedTimer.current) clearTimeout(addedTimer.current);
          addedTimer.current = setTimeout(
            () => setLastAddedId(null),
            ADDED_FEEDBACK_MS,
          );
        }
      });
    },
    [],
  );

  const addDish = useCallback(
    (dishId: string, portionId: string, quantity: number) => {
      runAction(
        () => addDishToCartAction({ dishId, portionId, quantity }),
        "Added to your cart.",
        { addedId: dishId },
      );
    },
    [runAction],
  );

  const addProduct = useCallback(
    (productId: string) => {
      runAction(
        () => addProductToCartAction({ productId, quantity: 1 }),
        "Added to your cart.",
        { addedId: productId },
      );
    },
    [runAction],
  );

  const setQuantity = useCallback(
    (cartItemId: string, quantity: number) => {
      runAction(
        () => updateCartItemQuantityAction({ cartItemId, quantity }),
        "Cart updated.",
      );
    },
    [runAction],
  );

  const removeItem = useCallback(
    (cartItemId: string) => {
      runAction(
        () => removeCartItemAction({ cartItemId }),
        "Item removed from your cart.",
      );
    },
    [runAction],
  );

  const clearCart = useCallback(() => {
    runAction(() => clearCartAction(), "Cart cleared.");
  }, [runAction]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      pending,
      notice,
      lastAddedId,
      addDish,
      addProduct,
      setQuantity,
      removeItem,
      clearCart,
      clearNotice,
    }),
    [
      cart,
      pending,
      notice,
      lastAddedId,
      addDish,
      addProduct,
      setQuantity,
      removeItem,
      clearCart,
      clearNotice,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside a CartProvider.");
  }
  return context;
}
