"use client";

import { DishCard } from "@/components/dashboard/dish-card";
import { Text } from "@/components/ui/text";
import type { KitchenDish } from "@/features/catalog/types";

type KitchenCatalogProps = {
  dishes: KitchenDish[];
  pending: boolean;
  lastAddedId?: string | null;
  onAdd: (dishId: string, portionId: string, quantity: number) => void;
};

export function KitchenCatalog({
  dishes,
  pending,
  lastAddedId = null,
  onAdd,
}: KitchenCatalogProps) {
  if (dishes.length === 0) {
    return (
      <div className="rounded-large border border-dashed border-outline-variant bg-surface px-extra-large-spacing py-very-large-spacing text-center">
        <Text variant="title-medium">The menu is not published yet.</Text>
        <Text variant="body-medium" tone="muted" className="mt-small-spacing">
          Fresh meals will appear here as soon as the kitchen publishes them.
        </Text>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Kitchen menu"
      aria-busy={pending}
      className="grid gap-base-spacing sm:grid-cols-2 xl:grid-cols-3"
    >
      {dishes.map((dish) => (
        <DishCard
          key={dish.id}
          dish={dish}
          pending={pending}
          justAdded={lastAddedId === dish.id}
          onAdd={onAdd}
        />
      ))}
    </div>
  );
}
