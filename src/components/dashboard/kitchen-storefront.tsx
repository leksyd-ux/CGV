"use client";

import { useCart } from "@/components/dashboard/cart-context";
import { KitchenCatalog } from "@/components/dashboard/kitchen-catalog";
import type { KitchenDish } from "@/features/catalog/types";

export function KitchenStorefront({ dishes }: { dishes: KitchenDish[] }) {
  const { addDish, pending, lastAddedId } = useCart();

  return (
    <KitchenCatalog
      dishes={dishes}
      pending={pending}
      lastAddedId={lastAddedId}
      onAdd={addDish}
    />
  );
}
