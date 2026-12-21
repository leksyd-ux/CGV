"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/dashboard/product-card";
import { Text } from "@/components/ui/text";
import { TextInput } from "@/components/ui/input";
import type { PantryProduct } from "@/features/catalog/types";

type PantryCatalogProps = {
  products: PantryProduct[];
  pending: boolean;
  lastAddedId?: string | null;
  onAdd: (productId: string) => void;
};

type ViewMode = "grid" | "list";

export function PantryCatalog({
  products,
  pending,
  lastAddedId = null,
  onAdd,
}: PantryCatalogProps) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<ViewMode>("grid");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((product) => {
      const haystack = [
        product.name,
        product.brand,
        product.categoryName,
        product.origin,
        product.sizeLabel,
        ...product.tags,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [products, query]);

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
    <div className="flex flex-col gap-base-spacing">
      <div className="flex flex-col gap-small-spacing rounded-large border border-outline-variant bg-surface p-base-spacing sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-md">
          <TextInput
            id="pantry-search"
            label="Search pantry"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, brand, or tag"
          />
        </div>
        <div className="flex items-center gap-small-spacing">
          <Text variant="label-small" tone="muted">
            View
          </Text>
          <div className="inline-flex rounded-medium border border-outline-variant bg-background p-[2px]">
            <button
              type="button"
              aria-pressed={view === "grid"}
              onClick={() => setView("grid")}
              className={`min-h-[44px] rounded-small px-medium-spacing font-body text-label-medium transition-colors ${
                view === "grid"
                  ? "bg-primary text-on-primary"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Grid
            </button>
            <button
              type="button"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className={`min-h-[44px] rounded-small px-medium-spacing font-body text-label-medium transition-colors ${
                view === "list"
                  ? "bg-primary text-on-primary"
                  : "text-text-muted hover:text-text"
              }`}
            >
              List
            </button>
          </div>
        </div>
      </div>

      <Text variant="body-small" tone="muted" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "product" : "products"}
        {query.trim() ? ` for "${query.trim()}"` : ""}
      </Text>

      {filtered.length === 0 ? (
        <div className="rounded-large border border-dashed border-outline-variant bg-surface px-extra-large-spacing py-very-large-spacing text-center">
          <Text variant="title-medium">No products match your search.</Text>
          <Text variant="body-medium" tone="muted" className="mt-small-spacing">
            Try a different name, brand, or tag.
          </Text>
        </div>
      ) : (
        <div
          role="region"
          aria-label="Pantry products"
          aria-busy={pending}
          className={
            view === "grid"
              ? "grid gap-base-spacing sm:grid-cols-2 xl:grid-cols-3"
              : "flex flex-col gap-base-spacing"
          }
        >
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              pending={pending}
              justAdded={lastAddedId === product.id}
              onAdd={onAdd}
              layout={view}
            />
          ))}
        </div>
      )}
    </div>
  );
}
