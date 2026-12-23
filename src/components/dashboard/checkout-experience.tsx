"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { SelectionCard } from "@/components/dashboard/selection-card";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import {
  BankIcon,
  CardIcon,
  LockIcon,
  PhoneIcon,
  PinIcon,
} from "@/components/ui/icons";
import { Text } from "@/components/ui/text";
import type { UserAddressView } from "@/features/addresses/types";
import type { CartSummary } from "@/features/cart/types";
import { ORDER_MINIMUM_KOBO } from "@/config/pricing";
import {
  createOrderAction,
  getCheckoutPreviewAction,
} from "@/features/checkout/actions";
import type {
  CheckoutPreview,
  PaymentMethodKey,
  PlacedOrder,
} from "@/features/checkout/types";
import { formatKoboAsNaira } from "@/lib/money";

const PAYMENT_METHODS: Array<{
  key: PaymentMethodKey;
  title: string;
  description: string;
  icon: ReactNode;
}> = [
  {
    key: "FLUTTERWAVE_CARD",
    title: "Card",
    description: "Visa, Mastercard or Verve",
    icon: <CardIcon className="h-5 w-5" />,
  },
  {
    key: "FLUTTERWAVE_TRANSFER",
    title: "Bank transfer",
    description: "Pay from your bank app",
    icon: <BankIcon className="h-5 w-5" />,
  },
  {
    key: "FLUTTERWAVE_USSD",
    title: "USSD",
    description: "Pay with a USSD code",
    icon: <PhoneIcon className="h-5 w-5" />,
  },
  {
    key: "FLUTTERWAVE_BANK_ACCOUNT",
    title: "Bank account",
    description: "Pay from a linked account",
    icon: <BankIcon className="h-5 w-5" />,
  },
];

const MANAGE_LINK_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-full border border-outline-variant bg-background px-base-spacing py-small-spacing font-body text-label-large text-text transition-colors hover:border-outline hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

type CheckoutExperienceProps = {
  cart: CartSummary;
  addresses: UserAddressView[];
  initialAddressId: string | null;
  initialPreview: CheckoutPreview | null;
};

export function CheckoutExperience({
  cart,
  addresses,
  initialAddressId,
  initialPreview,
}: CheckoutExperienceProps) {
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    initialAddressId,
  );
  const [preview, setPreview] = useState<CheckoutPreview | null>(
    initialPreview,
  );
  const [method, setMethod] = useState<PaymentMethodKey>("FLUTTERWAVE_CARD");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderPending, setOrderPending] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);

  async function handleAddressChange(addressId: string) {
    if (addressId === selectedAddressId || pending) return;
    setSelectedAddressId(addressId);
    setError(null);
    setOrderError(null);
    setPreview(null);
    setPending(true);
    try {
      const previewResult = await getCheckoutPreviewAction({ addressId });
      if (!previewResult.ok) {
        setError(previewResult.error);
        return;
      }
      setPreview(previewResult.data);
    } finally {
      setPending(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <Card>
        <div className="flex flex-col items-start gap-small-spacing">
          <Heading as="h2" size="title-large">
            Your cart is empty.
          </Heading>
          <Text variant="body-medium" tone="muted">
            Add meals from the Kitchen or products from the Pantry to check out.
          </Text>
          <ButtonLink href="/dashboard" variant="primary">
            Back to the dashboard
          </ButtonLink>
        </div>
      </Card>
    );
  }

  if (placedOrder) {
    return (
      <Card>
        <div className="flex flex-col items-start gap-small-spacing">
          <Heading as="h2" size="title-large">
            Order created
          </Heading>
          <Text variant="body-medium" tone="muted">
            Order {placedOrder.orderNumber} was created. Continue to payment or
            check its status in Orders.
          </Text>
          <ButtonLink href="/orders" variant="primary">
            View orders
          </ButtonLink>
        </div>
      </Card>
    );
  }

  const availableMethods = PAYMENT_METHODS;
  const selectedMethodTitle =
    PAYMENT_METHODS.find((payment) => payment.key === method)?.title ?? "Card";
  const blockingReason = !selectedAddressId
    ? "Add a delivery address to continue."
    : !preview
      ? "Choose a delivery address to see your total."
      : !preview.minimumMet
        ? `Orders start at ${formatKoboAsNaira(ORDER_MINIMUM_KOBO)}.`
        : null;
  const canPlaceOrder = blockingReason === null && !orderPending;

  async function handlePlaceOrder() {
    if (!canPlaceOrder || !selectedAddressId) return;
    setOrderError(null);
    setOrderPending(true);
    try {
      const result = await createOrderAction({
        addressId: selectedAddressId,
        paymentMethod: method,
      });
      if (!result.ok) {
        setOrderError(result.error);
        return;
      }
      if (result.data.paymentLink) {
        window.location.assign(result.data.paymentLink);
        return;
      }
      setPlacedOrder(result.data);
    } finally {
      setOrderPending(false);
    }
  }

  return (
    <div className="grid gap-large-spacing lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
      <div className="flex flex-col gap-large-spacing">
        <Card className="p-large-spacing">
          <section
            aria-label="Delivery address"
            className="flex flex-col gap-base-spacing"
          >
            <div className="flex flex-wrap items-center justify-between gap-small-spacing">
              <Heading as="h2" size="title-large">
                Delivery address
              </Heading>
              <Link href="/addresses" className={MANAGE_LINK_CLASSES}>
                Manage addresses
              </Link>
            </div>

            {addresses.length === 0 ? (
              <div className="rounded-large border border-dashed border-outline-variant bg-background px-extra-large-spacing py-very-large-spacing text-center">
                <Text variant="title-medium">No saved addresses.</Text>
                <Text
                  variant="body-medium"
                  tone="muted"
                  className="mt-small-spacing"
                >
                  Add an address to see delivery options.
                </Text>
                <div className="mt-small-spacing flex justify-center">
                  <ButtonLink href="/addresses" variant="secondary">
                    Add address
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <div
                role="radiogroup"
                aria-label="Delivery address"
                className="grid gap-small-spacing sm:grid-cols-2"
              >
                {addresses.map((address) => (
                  <SelectionCard
                    key={address.id}
                    name="delivery-address"
                    title={address.label}
                    description={`${address.street}, ${address.areaName ?? address.area}`}
                    meta={
                      address.phone
                        ? `${address.zone.name} · ${address.phone}`
                        : address.zone.name
                    }
                    icon={<PinIcon className="h-5 w-5" />}
                    selected={selectedAddressId === address.id}
                    onSelect={() => void handleAddressChange(address.id)}
                  />
                ))}
              </div>
            )}

            {pending ? (
              <div role="status" aria-live="polite">
                <Text variant="body-small" tone="muted">
                  Updating your total...
                </Text>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
              >
                <Text variant="body-small" className="text-on-error-container">
                  {error}
                </Text>
              </div>
            ) : null}

            {preview && !preview.minimumMet ? (
              <div
                role="alert"
                className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
              >
                <Text variant="body-small" className="text-on-error-container">
                  Orders start at {formatKoboAsNaira(ORDER_MINIMUM_KOBO)}. Add
                  another item to continue.
                </Text>
              </div>
            ) : null}
          </section>
        </Card>

        <Card className="p-large-spacing">
          <section
            aria-label="Payment method"
            className="flex flex-col gap-base-spacing"
          >
            <Heading as="h2" size="title-large">
              Payment method
            </Heading>
            <div
              role="radiogroup"
              aria-label="Payment method"
              className="grid gap-small-spacing sm:grid-cols-2"
            >
              {availableMethods.map((payment) => (
                <SelectionCard
                  key={payment.key}
                  name="payment-method"
                  title={payment.title}
                  description={payment.description}
                  icon={payment.icon}
                  selected={method === payment.key}
                  onSelect={() => setMethod(payment.key)}
                />
              ))}
            </div>
            <div className="flex items-start gap-small-spacing rounded-medium bg-surface-variant px-base-spacing py-small-spacing">
              <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
              <Text variant="body-small" tone="muted">
                Payments are processed by Flutterwave. K&amp;P never stores card
                details.
              </Text>
            </div>
          </section>
        </Card>
      </div>

      <aside aria-label="Order summary" className="lg:sticky lg:top-32">
        <Card>
          <div className="flex flex-col gap-large-spacing">
            <div className="flex flex-col gap-extra-small-spacing">
              <Heading as="h2" size="title-large">
                Order summary
              </Heading>
              <Text variant="body-small" tone="muted">
                {cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
              </Text>
            </div>

            <ul className="flex flex-col divide-y divide-outline-variant">
              {cart.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-small-spacing py-small-spacing first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-col gap-extra-small-spacing">
                    <span className="font-body text-title-small text-text">
                      {item.name}
                    </span>
                    <span className="font-body text-body-small text-text-muted">
                      {item.detail} · ×{item.quantity}
                    </span>
                  </div>
                  <span className="font-body text-price-small text-text">
                    {formatKoboAsNaira(item.lineTotalKobo)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="flex flex-col gap-small-spacing">
              <div className="flex items-center justify-between gap-base-spacing">
                <dt className="font-body text-body-medium text-text-muted">
                  Subtotal
                </dt>
                <dd className="font-body text-price-small text-text">
                  {formatKoboAsNaira(
                    preview?.subtotalKobo ?? cart.subtotalKobo,
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-base-spacing">
                <dt className="font-body text-body-medium text-text-muted">
                  Delivery
                </dt>
                <dd className="font-body text-price-small text-text">
                  {preview
                    ? formatKoboAsNaira(preview.deliveryFeeKobo)
                    : "Choose an address"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-base-spacing border-t border-outline-variant pt-small-spacing">
                <dt className="font-body text-title-medium text-text">Total</dt>
                <dd className="font-body text-price-large text-text">
                  {preview ? formatKoboAsNaira(preview.totalKobo) : "—"}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between gap-base-spacing rounded-medium bg-surface-variant px-base-spacing py-small-spacing">
              <Text variant="body-small" tone="muted">
                Payment method
              </Text>
              <Text variant="label-large">{selectedMethodTitle}</Text>
            </div>

            <div className="flex flex-col gap-small-spacing">
              <Button
                type="button"
                variant="primary"
                disabled={!canPlaceOrder}
                className="w-full"
                onClick={handlePlaceOrder}
                aria-describedby={
                  blockingReason ? "checkout-disabled-reason" : undefined
                }
              >
                {orderPending
                  ? "Placing order..."
                  : preview
                    ? `Place order · ${formatKoboAsNaira(preview.totalKobo)}`
                    : "Place order"}
              </Button>
              {blockingReason ? (
                <Text
                  id="checkout-disabled-reason"
                  variant="body-small"
                  tone="muted"
                >
                  {blockingReason}
                </Text>
              ) : null}
              {orderError ? (
                <div
                  role="alert"
                  className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
                >
                  <Text
                    variant="body-small"
                    className="text-on-error-container"
                  >
                    {orderError}
                  </Text>
                </div>
              ) : null}
            </div>

            <div className="flex items-start gap-small-spacing">
              <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
              <Text variant="body-small" tone="muted">
                One secure payment for the whole order.
              </Text>
            </div>
          </div>
        </Card>
      </aside>
    </div>
  );
}
