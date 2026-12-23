"use client";

import { useState } from "react";

import { QuantityStepper } from "@/components/dashboard/quantity-stepper";
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import type { CartItemSummary, CartSummary } from "@/features/cart/types";
import { formatKoboAsNaira } from "@/lib/money";

type CartDrawerProps = {
  cart: CartSummary;
  pending: boolean;
  onSetQuantity: (cartItemId: string, quantity: number) => void;
  onRemove: (cartItemId: string) => void;
  onClear: () => void;
};

function CartItemRow({
  item,
  pending,
  onSetQuantity,
  onRemove,
}: {
  item: CartItemSummary;
  pending: boolean;
  onSetQuantity: (cartItemId: string, quantity: number) => void;
  onRemove: (cartItemId: string) => void;
}) {
  return (
    <li className="flex flex-col gap-small-spacing rounded-large border border-outline-variant bg-surface p-base-spacing">
      <div className="flex items-start justify-between gap-small-spacing">
        <div className="flex min-w-0 flex-col gap-extra-small-spacing">
          <Text variant="label-small" tone="muted">
            {item.kind === "dish" ? "Kitchen" : "Pantry"}
          </Text>
          <Text variant="title-medium" className="break-words">
            {item.name}
          </Text>
          <Text variant="body-small" tone="muted">
            {item.detail} · {formatKoboAsNaira(item.unitPriceKobo)} each
          </Text>
        </div>
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          disabled={pending}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-medium px-small-spacing font-body text-label-medium text-error transition-colors hover:bg-error-container disabled:cursor-not-allowed disabled:text-disabled-text"
        >
          Remove
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-small-spacing">
        <QuantityStepper
          value={item.quantity}
          max={item.maxQuantity}
          label={`${item.name} quantity`}
          onChange={(quantity) => onSetQuantity(item.id, quantity)}
          disabled={pending}
        />
        <Text variant="label-large">
          {formatKoboAsNaira(item.lineTotalKobo)}
        </Text>
      </div>
    </li>
  );
}

export function CartDrawer({
  cart,
  pending,
  onSetQuantity,
  onRemove,
  onClear,
}: CartDrawerProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (cart.items.length === 0) {
    return (
      <div className="rounded-large border border-dashed border-outline-variant bg-surface px-extra-large-spacing py-very-large-spacing text-center">
        <Text variant="title-medium">Your cart is empty.</Text>
        <Text variant="body-medium" tone="muted" className="mt-small-spacing">
          Add meals from the Kitchen or products from the Pantry.
        </Text>
        <div className="mt-base-spacing flex flex-wrap justify-center gap-small-spacing">
          <ButtonLink href="/kitchen" variant="secondary">
            Browse Kitchen
          </ButtonLink>
          <ButtonLink href="/pantry" variant="secondary">
            Browse Pantry
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-base-spacing">
      <div className="flex flex-wrap items-center justify-between gap-small-spacing">
        <Text variant="body-small" tone="muted">
          {cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
        </Text>
        {confirmClear ? (
          <div className="flex flex-wrap items-center gap-small-spacing">
            <Text variant="body-small" tone="error">
              Clear all items?
            </Text>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              disabled={pending}
              className="inline-flex min-h-[44px] items-center font-body text-label-medium text-text-muted underline-offset-4 hover:underline disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                onClear();
              }}
              disabled={pending}
              className="inline-flex min-h-[44px] items-center font-body text-label-medium text-error underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-disabled-text"
            >
              Clear cart
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={pending}
            className="inline-flex min-h-[44px] items-center font-body text-label-medium text-error underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-disabled-text"
          >
            Clear cart
          </button>
        )}
      </div>

      <ul className="flex flex-col gap-small-spacing">
        {cart.items.map((item) => (
          <CartItemRow
            key={item.id}
            item={item}
            pending={pending}
            onSetQuantity={onSetQuantity}
            onRemove={onRemove}
          />
        ))}
      </ul>

      <div className="flex items-end justify-between gap-base-spacing rounded-large bg-primary-container p-large-spacing text-on-primary-container">
        <div className="flex flex-col gap-extra-small-spacing">
          <Heading as="h3" size="title-large">
            Subtotal
          </Heading>
          <Text variant="body-small">
            {cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
          </Text>
        </div>
        <Text variant="price-large">
          {formatKoboAsNaira(cart.subtotalKobo)}
        </Text>
      </div>

      <div className="flex flex-col gap-small-spacing">
        <ButtonLink href="/checkout" variant="primary" className="w-full">
          Checkout
        </ButtonLink>
        <Text variant="body-small" tone="muted" className="text-center">
          One secure payment for the whole order.
        </Text>
      </div>
    </div>
  );
}
