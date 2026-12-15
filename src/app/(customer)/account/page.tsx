import { AccountNameForm, MarketingPreferenceForm } from "@/components/account/profile-forms";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { ProfileAvatar } from "@/components/dashboard/profile-avatar";
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { formatProfileDate } from "@/lib/format-date";
import { requireCustomerSession } from "@/server/auth/session";
import { countUserAddresses } from "@/server/db/user-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account settings" };

const SECTION_LINK_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-medium px-base-spacing py-small-spacing font-body text-label-large text-text-muted transition-colors hover:bg-surface-variant hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const SECTION_CLASSES =
  "flex flex-col gap-base-spacing border-t border-outline-variant pt-large-spacing first:border-t-0 first:pt-0";

function StatusBadge({
  verified,
  label,
}: {
  verified: boolean;
  label: string;
}) {
  return (
    <span
      className={`inline-flex rounded-small px-small-spacing py-extra-small-spacing font-body text-label-small ${
        verified
          ? "bg-success-container text-success"
          : "bg-surface-variant text-text-muted"
      }`}
    >
      {label}
    </span>
  );
}

export default async function AccountPage() {
  const user = await requireCustomerSession();
  const addressCount = await countUserAddresses(user.id);
  const emailVerified = Boolean(user.emailVerifiedAt);
  const phoneVerified = Boolean(user.phone && user.phoneVerifiedAt);
  const memberSince = formatProfileDate(user.createdAt);
  const privacyAcknowledged = formatProfileDate(user.privacyAcknowledgedAt);

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav activeSection="account" profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-5xl flex-col gap-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <header className="flex flex-wrap items-end justify-between gap-base-spacing border-b border-outline-variant pb-large-spacing">
          <div className="flex items-center gap-base-spacing">
            <ProfileAvatar
              name={user.name}
              email={user.email}
              size="large"
            />
            <div className="flex min-w-0 flex-col gap-extra-small-spacing">
              <p className="font-body text-label-small uppercase text-secondary">
                Account settings
              </p>
              <Heading as="h1" size="headline-medium">
                {user.name ?? "Your profile"}
              </Heading>
              <Text variant="body-medium" tone="muted">
                {user.email ?? "No email on file"}
              </Text>
            </div>
          </div>
          {memberSince ? (
            <Text variant="body-small" tone="muted">
              Member since {memberSince}
            </Text>
          ) : null}
        </header>

        <div className="grid gap-large-spacing lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
          <nav
            aria-label="Account sections"
            className="flex flex-row flex-wrap gap-extra-small-spacing border-b border-outline-variant pb-small-spacing lg:sticky lg:top-24 lg:flex-col lg:border-b-0 lg:border-r lg:pb-0 lg:pr-base-spacing"
          >
            <a href="#profile" className={SECTION_LINK_CLASSES}>
              Profile
            </a>
            <a href="#contact" className={SECTION_LINK_CLASSES}>
              Contact &amp; verification
            </a>
            <a href="#preferences" className={SECTION_LINK_CLASSES}>
              Preferences
            </a>
            <a href="#security" className={SECTION_LINK_CLASSES}>
              Security
            </a>
            <a href="#addresses" className={SECTION_LINK_CLASSES}>
              Addresses
            </a>
          </nav>

          <div className="flex flex-col gap-very-large-spacing">
            <section id="profile" className={SECTION_CLASSES}>
              <div className="flex flex-col gap-extra-small-spacing">
                <Heading as="h2" size="title-large">
                  Profile
                </Heading>
                <Text variant="body-small" tone="muted">
                  The name shown on your account and order updates.
                </Text>
              </div>
              <AccountNameForm initialName={user.name} />
            </section>

            <section id="contact" className={SECTION_CLASSES}>
              <div className="flex flex-col gap-extra-small-spacing">
                <Heading as="h2" size="title-large">
                  Contact &amp; verification
                </Heading>
                <Text variant="body-small" tone="muted">
                  Your sign-in email and the phone number used for deliveries.
                </Text>
              </div>

              <dl className="flex flex-col divide-y divide-outline-variant">
                <div className="flex flex-col gap-small-spacing py-small-spacing first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="font-body text-label-large text-text">Email</dt>
                  <dd className="flex flex-wrap items-center gap-small-spacing">
                    <span className="font-body text-body-medium text-text">
                      {user.email ?? "Not set"}
                    </span>
                    <StatusBadge
                      verified={emailVerified}
                      label={emailVerified ? "Verified" : "Not verified"}
                    />
                  </dd>
                </div>
                <div className="flex flex-col gap-small-spacing py-small-spacing last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="font-body text-label-large text-text">Phone</dt>
                  <dd className="flex flex-wrap items-center gap-small-spacing">
                    <span className="font-body text-body-medium text-text">
                      {user.phone ?? "Not added"}
                    </span>
                    <StatusBadge
                      verified={phoneVerified}
                      label={phoneVerified ? "Verified" : "Not verified"}
                    />
                    {!phoneVerified ? (
                      <ButtonLink href="/verify-phone" variant="secondary">
                        Verify phone
                      </ButtonLink>
                    ) : null}
                  </dd>
                </div>
              </dl>
            </section>

            <section id="preferences" className={SECTION_CLASSES}>
              <div className="flex flex-col gap-extra-small-spacing">
                <Heading as="h2" size="title-large">
                  Preferences
                </Heading>
                <Text variant="body-small" tone="muted">
                  Control optional updates and see your privacy acknowledgment.
                </Text>
              </div>
              <MarketingPreferenceForm initialOptIn={user.marketingOptIn} />
              <div className="flex flex-col gap-extra-small-spacing border-t border-outline-variant pt-base-spacing">
                <span className="font-body text-label-large text-text">
                  Privacy notice
                </span>
                <Text variant="body-small" tone="muted">
                  {privacyAcknowledged
                    ? `Acknowledged on ${privacyAcknowledged}`
                    : "Not acknowledged yet"}
                </Text>
              </div>
            </section>

            <section id="security" className={SECTION_CLASSES}>
              <div className="flex flex-col gap-extra-small-spacing">
                <Heading as="h2" size="title-large">
                  Security
                </Heading>
                <Text variant="body-small" tone="muted">
                  Password changes are handled securely through your sign-in
                  email.
                </Text>
              </div>
              <div className="flex flex-wrap items-center gap-small-spacing">
                <ButtonLink href="/forgot-password" variant="secondary">
                  Reset password
                </ButtonLink>
                {!phoneVerified ? (
                  <ButtonLink href="/verify-phone" variant="secondary">
                    Verify phone
                  </ButtonLink>
                ) : null}
              </div>
            </section>

            <section id="addresses" className={SECTION_CLASSES}>
              <div className="flex flex-wrap items-center justify-between gap-base-spacing">
                <div className="flex flex-col gap-extra-small-spacing">
                  <Heading as="h2" size="title-large">
                    Addresses
                  </Heading>
                  <Text variant="body-small" tone="muted">
                    {addressCount === 1
                      ? "1 saved delivery address."
                      : `${addressCount} saved delivery addresses.`}
                  </Text>
                </div>
                <ButtonLink href="/addresses" variant="secondary">
                  Manage addresses
                </ButtonLink>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
