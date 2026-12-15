"use client";

import { useCart } from "@/components/dashboard/cart-context";
import { PantryCatalog } from "@/components/dashboard/pantry-catalog";
import type { PantryProduct } from "@/features/catalog/types";

export function PantryStorefront({ products }: { products: PantryProduct[] }) {
  const { addProduct, pending, lastAddedId } = useCart();

  return (
    <PantryCatalog
      products={products}
      pending={pending}
      lastAddedId={lastAddedId}
      onAdd={addProduct}
    />
  );
}
