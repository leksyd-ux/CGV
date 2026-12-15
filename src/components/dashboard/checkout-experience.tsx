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
  CashIcon,
  LockIcon,
  PhoneIcon,
  PinIcon,
} from "@/components/ui/icons";
import { Text } from "@/components/ui/text";
import type { UserAddressView } from "@/features/addresses/types";
import type { CartSummary } from "@/features/cart/types";
import { PANTRY_MINIMUM_KOBO } from "@/config/pricing";
import {
  createOrderAction,
  getCheckoutPreviewAction,
  getDeliveryAvailabilityAction,
} from "@/features/checkout/actions";
import type {
  CheckoutPreview,
  DeliveryAvailability,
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
  {
    key: "CASH_ON_DELIVERY",
    title: "Cash on delivery",
    description: "Pay the rider when it arrives",
    icon: <CashIcon className="h-5 w-5" />,
  },
];

const MANAGE_LINK_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-medium px-small-spacing font-body text-label-large text-text-muted underline decoration-outline underline-offset-4 transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type CheckoutExperienceProps = {
  cart: CartSummary;
  addresses: UserAddressView[];
  initialAddressId: string | null;
  initialPreview: CheckoutPreview | null;
  initialAvailability: DeliveryAvailability | null;
  phoneVerified: boolean;
};

export function CheckoutExperience({
  cart,
  addresses,
  initialAddressId,
  initialPreview,
  initialAvailability,
  phoneVerified,
}: CheckoutExperienceProps) {
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    initialAddressId,
  );
  const [preview, setPreview] = useState<CheckoutPreview | null>(
    initialPreview,
  );
  const [availability, setAvailability] = useState<DeliveryAvailability | null>(
    initialAvailability,
  );
  const [selectedWindowId, setSelectedWindowId] = useState<string | null>(
    initialAvailability?.windows[0]?.id ?? null,
  );
  const [method, setMethod] = useState<PaymentMethodKey>("FLUTTERWAVE_CARD");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderPending, setOrderPending] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  // Derived, not stored: if the cart/zone makes COD ineligible, fall back.
  const effectiveMethod =
    method === "CASH_ON_DELIVERY" && !preview?.codEligible
      ? "FLUTTERWAVE_CARD"
      : method;

  async function handleAddressChange(addressId: string) {
    if (addressId === selectedAddressId || pending) return;
    setSelectedAddressId(addressId);
    setError(null);
    setOrderError(null);
    setPreview(null);
    setAvailability(null);
    setSelectedWindowId(null);
    setPending(true);
    try {
      const [previewResult, availabilityResult] = await Promise.all([
        getCheckoutPreviewAction({ addressId }),
        getDeliveryAvailabilityAction({ addressId }),
      ]);

      if (!previewResult.ok) {
        setError(previewResult.error);
        return;
      }
      setPreview(previewResult.data);

      if (availabilityResult.ok) {
        setAvailability(availabilityResult.data);
        setSelectedWindowId(availabilityResult.data.windows[0]?.id ?? null);
      } else {
        setError(availabilityResult.error);
      }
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
            Order placed
          </Heading>
          <Text variant="body-medium" tone="muted">
            Order {placedOrder.orderNumber} is awaiting admin confirmation for
            cash on delivery. You can see it in Orders.
          </Text>
          <ButtonLink href="/orders" variant="primary">
            View orders
          </ButtonLink>
        </div>
      </Card>
    );
  }

  const availableMethods = PAYMENT_METHODS.filter(
    (payment) =>
      payment.key !== "CASH_ON_DELIVERY" || Boolean(preview?.codEligible),
  );
  const selectedMethodTitle =
    PAYMENT_METHODS.find((payment) => payment.key === effectiveMethod)?.title ??
    "Card";
  const blockingReason = !phoneVerified
    ? "Verify your phone number before paying."
    : !selectedAddressId
      ? "Add a delivery address to continue."
      : !preview
        ? "Choose a delivery address to see your total."
        : !preview.cookedMinimumMet
          ? "Cooked orders start at one 1 kg bowl."
          : !preview.pantryMinimumMet
            ? `Pantry orders start at ${formatKoboAsNaira(PANTRY_MINIMUM_KOBO)}.`
            : !selectedWindowId
              ? "Choose a delivery slot to continue."
              : null;
  const canPlaceOrder = blockingReason === null && !orderPending;

  async function handlePlaceOrder() {
    if (!canPlaceOrder || !selectedAddressId || !selectedWindowId) return;
    setOrderError(null);
    setOrderPending(true);
    try {
      const result = await createOrderAction({
        addressId: selectedAddressId,
        windowId: selectedWindowId,
        paymentMethod: effectiveMethod,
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
      <div className="flex flex-col gap-very-large-spacing">
        <section
          aria-label="Delivery address"
          className="flex flex-col gap-small-spacing"
        >
          <div className="flex flex-wrap items-end justify-between gap-small-spacing">
            <Heading as="h2" size="title-large">
              Delivery address
            </Heading>
            <Link href="/addresses" className={MANAGE_LINK_CLASSES}>
              Manage addresses
            </Link>
          </div>

          {addresses.length === 0 ? (
            <div className="rounded-large border border-dashed border-outline-variant bg-surface px-extra-large-spacing py-very-large-spacing text-center">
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
                  meta={`${address.zone.name} · ${address.phone}`}
                  icon={<PinIcon className="h-5 w-5" />}
                  selected={selectedAddressId === address.id}
                  onSelect={() => void handleAddressChange(address.id)}
                />
              ))}
            </div>
          )}

          {!phoneVerified ? (
            <div className="flex flex-col items-start gap-small-spacing rounded-medium border border-outline-variant bg-surface px-base-spacing py-small-spacing">
              <Text variant="body-small" tone="muted">
                Verify your phone number before paying.
              </Text>
              <ButtonLink href="/verify-phone" variant="secondary">
                Verify phone
              </ButtonLink>
            </div>
          ) : null}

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

          {preview && !preview.cookedMinimumMet ? (
            <div
              role="alert"
              className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
            >
              <Text variant="body-small" className="text-on-error-container">
                Cooked orders start at one 1 kg bowl. Add another bowl to
                continue.
              </Text>
            </div>
          ) : null}

          {preview && !preview.pantryMinimumMet ? (
            <div
              role="alert"
              className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
            >
              <Text variant="body-small" className="text-on-error-container">
                Pantry orders start at {formatKoboAsNaira(PANTRY_MINIMUM_KOBO)}.
                Add more pantry items to continue.
              </Text>
            </div>
          ) : null}
        </section>

        <section
          aria-label="Delivery slot"
          className="flex flex-col gap-small-spacing"
        >
          <Heading as="h2" size="title-large">
            Delivery slot
          </Heading>

          {pending ? (
            <div role="status" aria-live="polite">
              <Text variant="body-small" tone="muted">
                Loading delivery slots...
              </Text>
            </div>
          ) : availability ? (
            availability.windows.length === 0 ? (
              <div className="rounded-medium border border-outline-variant bg-surface px-base-spacing py-small-spacing">
                <Text variant="body-small" tone="muted">
                  No delivery slots are open for {availability.dateLabel}.
                  Please try another address or contact support.
                </Text>
              </div>
            ) : (
              <>
                <Text variant="body-small" tone="muted">
                  {availability.dateLabel}
                </Text>
                <div
                  role="radiogroup"
                  aria-label="Delivery slot"
                  className="grid gap-small-spacing sm:grid-cols-2"
                >
                  {availability.windows.map((slot) => (
                    <SelectionCard
                      key={slot.id}
                      name="delivery-window"
                      title={slot.label}
                      description="2-hour delivery window"
                      meta={`${slot.remaining} left`}
                      icon={<PinIcon className="h-5 w-5" />}
                      selected={selectedWindowId === slot.id}
                      onSelect={() => setSelectedWindowId(slot.id)}
                    />
                  ))}
                </div>
              </>
            )
          ) : (
            <Text variant="body-small" tone="muted">
              Choose a delivery address to see available slots.
            </Text>
          )}
        </section>

        <section
          aria-label="Payment method"
          className="flex flex-col gap-small-spacing"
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
                selected={effectiveMethod === payment.key}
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
      </div>

      <aside
        aria-label="Order summary"
        className="lg:sticky lg:top-base-spacing"
      >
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
                    ? preview.freeDelivery
                      ? "Free"
                      : formatKoboAsNaira(preview.deliveryFeeKobo)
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
