// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import type { ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

export type ViewState = "loading" | "empty" | "error" | "success";

export type AccountSnapshot = {
  name: string | null;
  email: string | null;
  phone: string | null;
  phoneVerifiedAt: Date | null;
  marketingOptIn: boolean;
};

type StateFrameProps = {
  state: ViewState;
  title: string;
  emptyMessage?: string;
  emptyAction?: ReactNode;
  errorMessage?: string;
  children?: ReactNode;
};

export function SectionStateFrame({
  state,
  title,
  emptyMessage,
  emptyAction,
  errorMessage = "Something went wrong loading this section. Please try again.",
  children,
}: StateFrameProps) {
  if (state === "loading") {
    return (
      <Card>
        <div
          className="flex flex-col gap-small-spacing"
          role="status"
          aria-live="polite"
        >
          <Heading as="h2" size="title-large">
            {title}
          </Heading>
          <Text variant="body-medium" tone="muted">
            Loading...
          </Text>
        </div>
      </Card>
    );
  }

  if (state === "error") {
    return (
      <Card>
        <div className="flex flex-col gap-small-spacing" role="alert">
          <Heading as="h2" size="title-large">
            {title}
          </Heading>
          <Text variant="body-medium" tone="error">
            {errorMessage}
          </Text>
        </div>
      </Card>
    );
  }

  if (state === "empty") {
    return (
      <Card>
        <div className="flex flex-col gap-small-spacing">
          <Heading as="h2" size="title-large">
            {title}
          </Heading>
          {emptyMessage ? (
            <Text variant="body-medium" tone="muted">
              {emptyMessage}
            </Text>
          ) : null}
          {emptyAction ? (
            <div className="pt-extra-small-spacing">{emptyAction}</div>
          ) : null}
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex flex-col gap-small-spacing">
        <Heading as="h2" size="title-large">
          {title}
        </Heading>
        {children}
      </div>
    </Card>
  );
}

export function KitchenEmptySection({
  state = "empty",
}: {
  state?: ViewState;
}) {
  return (
    <SectionStateFrame
      state={state}
      title="Kitchen"
      emptyMessage="The menu is not published yet."
    />
  );
}

export function PantryEmptySection({ state = "empty" }: { state?: ViewState }) {
  return (
    <SectionStateFrame
      state={state}
      title="Pantry"
      emptyMessage="The catalog is not published yet."
    />
  );
}

export function OrdersEmptySection({ state = "empty" }: { state?: ViewState }) {
  return (
    <SectionStateFrame
      state={state}
      title="Orders"
      emptyMessage="You have no orders yet."
    />
  );
}

export function AddressesEmptySection({
  state = "empty",
}: {
  state?: ViewState;
}) {
  return (
    <SectionStateFrame
      state={state}
      title="Addresses"
      emptyMessage="No saved addresses."
      emptyAction={
        <div className="flex flex-col items-start gap-extra-small-spacing">
          <Button
            type="button"
            variant="primary"
            disabled
            aria-describedby="addresses-disabled-why"
          >
            Add address
          </Button>
          <Text id="addresses-disabled-why" variant="body-small" tone="muted">
            Delivery areas are not set up yet.
          </Text>
        </div>
      }
    />
  );
}

export function AccountSection({
  account,
  state = "success",
}: {
  account: AccountSnapshot;
  state?: ViewState;
}) {
  const isPhoneVerified = Boolean(account.phone && account.phoneVerifiedAt);

  return (
    <SectionStateFrame
      state={state}
      title="Account"
      emptyMessage="No account details available."
    >
      <dl className="flex flex-col gap-small-spacing">
        <div>
          <dt className="font-body text-label-medium text-text-muted">Name</dt>
          <dd className="font-body text-body-medium text-text">
            {account.name ?? "Not set"}
          </dd>
        </div>
        <div>
          <dt className="font-body text-label-medium text-text-muted">Email</dt>
          <dd className="font-body text-body-medium text-text">
            {account.email ?? "Not set"}
          </dd>
        </div>
        <div>
          <dt className="font-body text-label-medium text-text-muted">Phone</dt>
          <dd className="flex flex-wrap items-center gap-small-spacing font-body text-body-medium text-text">
            <span>
              {isPhoneVerified && account.phone
                ? account.phone
                : "Not verified yet (required before completing a purchase)"}
            </span>
            {!isPhoneVerified ? (
              <ButtonLink href="/verify-phone" variant="secondary">
                Verify phone
              </ButtonLink>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="font-body text-label-medium text-text-muted">
            Marketing updates
          </dt>
          <dd className="font-body text-body-medium text-text">
            {account.marketingOptIn ? "Opted in" : "Off"}
          </dd>
        </div>
      </dl>
    </SectionStateFrame>
  );
}
