"use client";

import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import type { PantryProduct } from "@/features/catalog/types";
import { formatKoboAsNaira } from "@/lib/money";
import { TagList } from "@/components/dashboard/tag-list";

type ProductCardProps = {
  product: PantryProduct;
  pending: boolean;
  justAdded?: boolean;
  onAdd: (productId: string) => void;
};

export function ProductCard({
  product,
  pending,
  justAdded = false,
  onAdd,
}: ProductCardProps) {
  const isOutOfStock = product.stockQuantity < 1;
  const isLowStock =
    !isOutOfStock && product.stockQuantity <= product.lowStockThreshold;

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-large border border-outline-variant bg-surface shadow-level-1 transition-shadow duration-200 hover:shadow-level-2 motion-reduce:transition-none">
      <div className="aspect-[4/3] w-full overflow-hidden bg-surface-variant">
        {/* eslint-disable-next-line @next/next/no-img-element -- Admin-supplied product image URLs are remote. */}
        <img
          src={product.imageUrl}
          alt={product.altText}
          className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]"
          loading="lazy"
        />
      </div>

      <div className="flex flex-1 flex-col gap-small-spacing p-base-spacing">
        <div className="flex min-w-0 flex-col gap-extra-small-spacing">
          <Text variant="label-small" tone="muted">
            {product.brand}
          </Text>
          <Heading as="h3" size="title-large" className="break-words">
            {product.name}
          </Heading>
          <Text variant="body-small" tone="muted">
            {product.sizeLabel} · {product.isImported ? "Imported" : "Local"} ·{" "}
            {product.origin}
          </Text>
        </div>

        <TagList tags={product.tags} />

        {product.sourcingNote ? (
          <Text variant="body-small" tone="muted">
            {product.sourcingNote}
          </Text>
        ) : null}

        <div className="mt-auto flex flex-col gap-small-spacing">
          <Text variant="label-large">
            {formatKoboAsNaira(product.priceKobo)}
          </Text>
          <Text variant="body-small" tone={isOutOfStock ? "error" : "muted"}>
            {isOutOfStock
              ? "Out of stock"
              : isLowStock
                ? `Only ${product.stockQuantity} left`
                : "In stock"}
          </Text>
          <Button
            type="button"
            onClick={() => onAdd(product.id)}
            disabled={pending || isOutOfStock}
          >
            {isOutOfStock
              ? "Out of stock"
              : justAdded
                ? "Added to cart"
                : "Add to cart"}
          </Button>
        </div>
      </div>
    </article>
  );
}
