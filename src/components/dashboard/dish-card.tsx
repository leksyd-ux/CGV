"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { MAX_DISH_QUANTITY } from "@/features/cart/constants";
import type { KitchenDish } from "@/features/catalog/types";
import { formatKoboAsNaira } from "@/lib/money";
import { QuantityStepper } from "@/components/dashboard/quantity-stepper";
import { TagList } from "@/components/dashboard/tag-list";

type DishCardProps = {
  dish: KitchenDish;
  pending: boolean;
  justAdded?: boolean;
  onAdd: (dishId: string, portionId: string, quantity: number) => void;
};

export function DishCard({
  dish,
  pending,
  justAdded = false,
  onAdd,
}: DishCardProps) {
  const [portionId, setPortionId] = useState(dish.portions[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);

  const selectedPortion =
    dish.portions.find((portion) => portion.id === portionId) ??
    dish.portions[0] ??
    null;
  const disabled = pending || dish.isSoldOut || !selectedPortion;
  const lineTotalKobo = selectedPortion
    ? selectedPortion.priceKobo * quantity
    : 0;
  const buttonLabel = dish.isSoldOut
    ? "Sold out"
    : justAdded
      ? "Added to cart"
      : selectedPortion
        ? `Add ${quantity} × ${selectedPortion.label} · ${formatKoboAsNaira(lineTotalKobo)}`
        : "Unavailable";

  return (
    <article className="flex h-full min-w-0 flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-1 transition-shadow duration-200 hover:shadow-level-2 motion-reduce:transition-none">
      {dish.imageUrl ? (
        <div className="aspect-[4/3] w-full overflow-hidden rounded-medium bg-surface-variant">
          {/* eslint-disable-next-line @next/next/no-img-element -- Admin-supplied dish image URLs are remote. */}
          <img
            src={dish.imageUrl}
            alt={dish.altText ?? dish.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      ) : null}
      <div className="flex items-start justify-between gap-small-spacing">
        <Heading as="h3" size="title-large" className="min-w-0 break-words">
          {dish.name}
        </Heading>
        {dish.isSoldOut ? (
          <span className="rounded-full bg-error-container px-small-spacing py-extra-small-spacing font-body text-label-small text-on-error-container">
            Sold out
          </span>
        ) : null}
      </div>

      <Text variant="body-medium" className="break-words">
        {dish.description}
      </Text>
      <Text variant="body-small" tone="muted" className="break-words">
        Ingredients: {dish.ingredients}
      </Text>
      <TagList tags={dish.tags} />

      {dish.portions.length > 0 ? (
        <div
          role="group"
          aria-label={`Choose a bowl size of ${dish.name}`}
          className="mt-auto grid gap-small-spacing sm:grid-cols-2"
        >
          {dish.portions.map((portion) => (
            <button
              key={portion.id}
              type="button"
              aria-pressed={selectedPortion?.id === portion.id}
              onClick={() => setPortionId(portion.id)}
              className={`flex min-h-[60px] flex-col items-start justify-center rounded-medium border px-medium-spacing py-small-spacing text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                selectedPortion?.id === portion.id
                  ? "border-primary bg-primary-container text-on-primary-container"
                  : "border-outline-variant bg-background text-text hover:bg-surface-variant"
              }`}
            >
              <span className="font-body text-label-medium">
                {portion.label}
              </span>
              <span className="font-body text-price-small">
                {formatKoboAsNaira(portion.priceKobo)}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <Text variant="body-small" tone="error">
          No bowl sizes are available right now.
        </Text>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-small-spacing">
        <QuantityStepper
          value={quantity}
          max={MAX_DISH_QUANTITY}
          label={`${dish.name} quantity`}
          onChange={setQuantity}
          disabled={disabled}
        />
        <Button
          type="button"
          onClick={() =>
            selectedPortion && onAdd(dish.id, selectedPortion.id, quantity)
          }
          disabled={disabled}
          className="min-w-0 whitespace-normal text-center"
        >
          {buttonLabel}
        </Button>
      </div>
    </article>
  );
}
