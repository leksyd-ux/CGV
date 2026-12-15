import type { ReactNode } from "react";
import { ProfileAvatar } from "@/components/dashboard/profile-avatar";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { formatProfileDate } from "@/lib/format-date";

export type ViewState = "loading" | "empty" | "error" | "success";

export type AccountSnapshot = {
  name: string | null;
  email: string | null;
  phone: string | null;
  phoneVerifiedAt: Date | null;
  marketingOptIn: boolean;
  privacyAcknowledgedAt?: Date | null;
  createdAt?: Date | null;
  emailVerifiedAt?: Date | null;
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

export function OrdersEmptySection({ state = "empty" }: { state?: ViewState }) {
  return (
    <SectionStateFrame
      state={state}
      title="Orders"
      emptyMessage="You have no orders yet."
    />
  );
}

function AccountDetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-extra-small-spacing py-base-spacing first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-base-spacing">
      <dt className="font-body text-label-medium text-text-muted">{label}</dt>
      <dd className="font-body text-body-medium text-text sm:text-right">
        {children}
      </dd>
    </div>
  );
}

export function AccountSection({
  account,
  addressCount,
  state = "success",
}: {
  account: AccountSnapshot;
  addressCount?: number;
  state?: ViewState;
}) {
  const isPhoneVerified = Boolean(account.phone && account.phoneVerifiedAt);
  const isEmailVerified = Boolean(account.emailVerifiedAt);
  const memberSince = formatProfileDate(account.createdAt);
  const privacyAcknowledged = formatProfileDate(account.privacyAcknowledgedAt);

  return (
    <SectionStateFrame
      state={state}
      title="Account"
      emptyMessage="No account details available."
    >
      <div className="flex flex-col gap-large-spacing">
        <div className="flex items-center gap-base-spacing border-b border-outline-variant pb-large-spacing">
          <ProfileAvatar
            name={account.name}
            email={account.email}
            size="large"
          />
          <div className="flex min-w-0 flex-col gap-extra-small-spacing">
            <span className="truncate font-display text-title-large text-text">
              {account.name ?? "Your profile"}
            </span>
            <span className="truncate font-body text-body-medium text-text-muted">
              {account.email ?? "No email on file"}
            </span>
          </div>
        </div>

        <dl className="flex flex-col divide-y divide-outline-variant">
          <AccountDetailRow label="Full name">
            {account.name ?? "Not set"}
          </AccountDetailRow>
          <AccountDetailRow label="Email">
            <span className="inline-flex flex-wrap items-center gap-small-spacing">
              <span>{account.email ?? "Not set"}</span>
              <span
                className={`inline-flex items-center rounded-small px-small-spacing py-extra-small-spacing font-body text-label-small ${
                  isEmailVerified
                    ? "bg-success-container text-success"
                    : "bg-surface-variant text-text-muted"
                }`}
              >
                {isEmailVerified ? "Verified" : "Not verified"}
              </span>
            </span>
          </AccountDetailRow>
          <AccountDetailRow label="Phone">
            {isPhoneVerified && account.phone ? (
              <span className="inline-flex flex-wrap items-center gap-small-spacing">
                <span>{account.phone}</span>
                <span className="inline-flex items-center rounded-small bg-success-container px-small-spacing py-extra-small-spacing font-body text-label-small text-success">
                  Verified
                </span>
              </span>
            ) : (
              <span className="inline-flex flex-wrap items-center gap-small-spacing sm:justify-end">
                <span>
                  Not verified yet (required before completing a purchase)
                </span>
                <ButtonLink href="/verify-phone" variant="secondary">
                  Verify phone
                </ButtonLink>
              </span>
            )}
          </AccountDetailRow>
          <AccountDetailRow label="Marketing updates">
            {account.marketingOptIn ? "On" : "Off"}
          </AccountDetailRow>
          <AccountDetailRow label="Privacy notice">
            {privacyAcknowledged
              ? `Acknowledged ${privacyAcknowledged}`
              : "Not acknowledged yet"}
          </AccountDetailRow>
          {memberSince ? (
            <AccountDetailRow label="Member since">
              {memberSince}
            </AccountDetailRow>
          ) : null}
          {typeof addressCount === "number" ? (
            <AccountDetailRow label="Saved addresses">
              {addressCount === 1 ? "1 address" : `${addressCount} addresses`}
            </AccountDetailRow>
          ) : null}
        </dl>
      </div>
    </SectionStateFrame>
  );
}
