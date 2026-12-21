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
  layout?: "grid" | "list";
};

export function ProductCard({
  product,
  pending,
  justAdded = false,
  onAdd,
  layout = "grid",
}: ProductCardProps) {
  const isOutOfStock = product.stockQuantity < 1;
  const isLowStock =
    !isOutOfStock && product.stockQuantity <= product.lowStockThreshold;

  const list = layout === "list";

  return (
    <article
      id={`product-${product.id}`}
      className={`group flex h-full min-w-0 scroll-mt-24 overflow-hidden rounded-large border border-outline-variant bg-surface shadow-level-1 transition-shadow duration-200 hover:shadow-level-2 motion-reduce:transition-none ${
        list ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      <div
        className={`overflow-hidden bg-surface-variant ${
          list ? "aspect-[4/3] w-full sm:w-56 sm:shrink-0" : "aspect-[4/3] w-full"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Admin-supplied product image URLs are remote. */}
        <img
          src={product.imageUrl}
          alt={product.altText}
          className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]"
          loading="lazy"
        />
      </div>

      <div className="flex flex-1 flex-col gap-base-spacing p-large-spacing">
        <div className="flex min-w-0 flex-col gap-extra-small-spacing">
          <Text variant="label-small" tone="muted">
            {product.brand}
          </Text>
          <Heading as="h3" size="title-large" className="break-words">
            {product.name}
          </Heading>
          <Text variant="body-small" tone="muted">
            {product.sizeLabel} · {product.productType} ·{" "}
            {product.isImported ? "Imported" : "Local"} · {product.origin}
          </Text>
        </div>

        <TagList tags={product.tags} />

        {product.sourcingNote ? (
          <Text variant="body-small" tone="muted">
            {product.sourcingNote}
          </Text>
        ) : null}

        <div className="mt-auto flex flex-col gap-base-spacing border-t border-outline-variant pt-base-spacing">
          <div className="flex items-center justify-between gap-small-spacing">
            <Text variant="price-small">
              {formatKoboAsNaira(product.priceKobo)}
            </Text>
            <span
              className={`inline-flex items-center rounded-full px-medium-spacing py-extra-small-spacing font-body text-label-small ${
                isOutOfStock
                  ? "bg-error-container text-on-error-container"
                  : isLowStock
                    ? "bg-primary-container text-on-primary-container"
                    : "bg-success-container text-success"
              }`}
            >
              {isOutOfStock
                ? "Out of stock"
                : isLowStock
                  ? `Only ${product.stockQuantity} left`
                  : "In stock"}
            </span>
          </div>
          <Button
            type="button"
            className={list ? "w-full sm:w-auto sm:self-start" : "w-full"}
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
