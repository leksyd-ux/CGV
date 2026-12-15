"use client";

import { ProductCard } from "@/components/dashboard/product-card";
import { Text } from "@/components/ui/text";
import type { PantryProduct } from "@/features/catalog/types";

type PantryCatalogProps = {
  products: PantryProduct[];
  pending: boolean;
  lastAddedId?: string | null;
  onAdd: (productId: string) => void;
};

export function PantryCatalog({
  products,
  pending,
  lastAddedId = null,
  onAdd,
}: PantryCatalogProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-large border border-dashed border-outline-variant bg-surface px-extra-large-spacing py-very-large-spacing text-center">
        <Text variant="title-medium">The catalog is not published yet.</Text>
        <Text variant="body-medium" tone="muted" className="mt-small-spacing">
          Imported and local products will appear here once they are available.
        </Text>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Pantry products"
      aria-busy={pending}
      className="grid gap-base-spacing sm:grid-cols-2 xl:grid-cols-3"
    >
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          pending={pending}
          justAdded={lastAddedId === product.id}
          onAdd={onAdd}
        />
      ))}
    </div>
  );
}
