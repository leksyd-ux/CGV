"use client";

// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { TextInput } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import {
  acknowledgePrivacyAction,
  saveMarketingChoiceAction,
  saveOnboardingAddressAction,
  saveProfileNameAction,
} from "@/features/onboarding/actions";
import {
  DEFAULT_MARKETING_OPT_IN,
  EMPTY_ZONES_MESSAGE,
  type OnboardingStep,
} from "@/features/onboarding/service";

export type DeliveryZoneOption = {
  id: string;
  name: string;
};

type OnboardingWizardProps = {
  initialName: string | null;
  initialMarketingOptIn: boolean;
  zones: DeliveryZoneOption[];
};

export function OnboardingWizard({
  initialName,
  initialMarketingOptIn,
  zones,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep>(1);
  const [privacyChecked, setPrivacyChecked] = useState(false);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(
    initialMarketingOptIn ?? DEFAULT_MARKETING_OPT_IN,
  );
  const [name, setName] = useState(initialName ?? "");
  const [label, setLabel] = useState("");
  const [area, setArea] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [phone, setPhone] = useState("");
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStep1Submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!privacyChecked) {
      setError("Please acknowledge the privacy notice before continuing.");
      return;
    }
    setIsPending(true);
    try {
      const res = await acknowledgePrivacyAction({ acknowledged: true });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPrivacyAcknowledged(true);
      setStep(2);
    } finally {
      setIsPending(false);
    }
  }

  async function handleStep2Submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!privacyAcknowledged) return;
    setError(null);
    setIsPending(true);
    try {
      const res = await saveMarketingChoiceAction({ marketingOptIn });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setStep(3);
    } finally {
      setIsPending(false);
    }
  }

  async function handleStep3Submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!privacyAcknowledged) return;
    setError(null);
    setIsPending(true);
    try {
      const res = await saveProfileNameAction({ name });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setStep(4);
    } finally {
      setIsPending(false);
    }
  }

  async function handleStep4Submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!privacyAcknowledged) return;
    setError(null);
    setIsPending(true);
    try {
      const res = await saveOnboardingAddressAction({
        label,
        area,
        street,
        landmark,
        phone,
        zoneId,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card className="max-w-lg">
      <div className="flex flex-col gap-base-spacing">
        <Text variant="label-small" tone="muted">
          Step {step} of 4
        </Text>

        {step === 1 ? (
          <form
            onSubmit={handleStep1Submit}
            className="flex flex-col gap-base-spacing"
            noValidate
          >
            <Heading as="h1" size="headline-medium">
              Privacy notice
            </Heading>
            <div className="flex flex-col gap-small-spacing">
              <Text variant="body-medium">
                We collect only the details needed to run your orders: your
                email, your Nigerian phone number when verified at checkout,
                your name, your delivery addresses, your order history, and your
                payment reference.
              </Text>
              <Text variant="body-medium" tone="muted">
                We never store card details. Order records are kept as required
                by law, and you can request access, correction, or deletion of
                your personal data at any time.
              </Text>
            </div>
            <label className="flex min-h-[44px] cursor-pointer items-start gap-small-spacing">
              <input
                id="privacy-ack"
                type="checkbox"
                checked={privacyChecked}
                onChange={(event) => setPrivacyChecked(event.target.checked)}
                className="mt-1 h-5 w-5 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
              />
              <span className="font-body text-body-medium text-text">
                I have read and acknowledge this privacy notice.
              </span>
            </label>
            {error ? <ErrorBanner message={error} /> : null}
            <Button
              type="submit"
              variant="primary"
              disabled={isPending || !privacyChecked}
            >
              {isPending ? "Saving..." : "Continue"}
            </Button>
          </form>
        ) : null}

        {step === 2 ? (
          <form
            onSubmit={handleStep2Submit}
            className="flex flex-col gap-base-spacing"
            noValidate
          >
            <Heading as="h1" size="headline-medium">
              Marketing updates
            </Heading>
            <Text variant="body-medium" tone="muted">
              Optional. Leave unchecked if you only want order and delivery
              updates.
            </Text>
            <label className="flex min-h-[44px] cursor-pointer items-start gap-small-spacing">
              <input
                id="marketing-opt-in"
                type="checkbox"
                checked={marketingOptIn}
                onChange={(event) => setMarketingOptIn(event.target.checked)}
                className="mt-1 h-5 w-5 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
              />
              <span className="font-body text-body-medium text-text">
                Send me occasional menu and pantry updates by SMS or email.
              </span>
            </label>
            {error ? <ErrorBanner message={error} /> : null}
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? "Saving..." : "Continue"}
            </Button>
          </form>
        ) : null}

        {step === 3 ? (
          <form
            onSubmit={handleStep3Submit}
            className="flex flex-col gap-base-spacing"
            noValidate
          >
            <Heading as="h1" size="headline-medium">
              Your name
            </Heading>
            <Text variant="body-medium" tone="muted">
              Optional. Helps riders and support address you accurately.
            </Text>
            <TextInput
              id="onboarding-name"
              name="name"
              type="text"
              autoComplete="name"
              label="Full name (optional)"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {error ? <ErrorBanner message={error} /> : null}
            <div className="flex flex-wrap gap-small-spacing">
              <Button type="submit" variant="primary" disabled={isPending}>
                {isPending ? "Saving..." : "Continue"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isPending}
                onClick={() => setStep(4)}
              >
                Skip for now
              </Button>
            </div>
          </form>
        ) : null}

        {step === 4 ? (
          zones.length === 0 ? (
            <div className="flex flex-col gap-base-spacing">
              <Heading as="h1" size="headline-medium">
                Delivery address
              </Heading>
              <Text variant="body-medium" tone="muted">
                {EMPTY_ZONES_MESSAGE} You can skip this step and add an address
                later.
              </Text>
              <Button
                type="button"
                variant="primary"
                onClick={() => router.push("/dashboard")}
              >
                Continue to dashboard
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleStep4Submit}
              className="flex flex-col gap-base-spacing"
              noValidate
            >
              <Heading as="h1" size="headline-medium">
                Delivery address
              </Heading>
              <div className="flex flex-col gap-extra-small-spacing">
                <label
                  htmlFor="address-zone"
                  className="font-body text-label-large text-text"
                >
                  Delivery area
                </label>
                <select
                  id="address-zone"
                  value={zoneId}
                  onChange={(event) => setZoneId(event.target.value)}
                  className="min-h-[44px] w-full rounded-small border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
                >
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
              </div>
              <TextInput
                id="address-label"
                label="Label"
                hint="For example: Home or Office"
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                required
              />
              <TextInput
                id="address-area"
                label="Area"
                value={area}
                onChange={(event) => setArea(event.target.value)}
                required
              />
              <TextInput
                id="address-street"
                label="Street address"
                value={street}
                onChange={(event) => setStreet(event.target.value)}
                required
              />
              <TextInput
                id="address-landmark"
                label="Landmark (optional)"
                value={landmark}
                onChange={(event) => setLandmark(event.target.value)}
              />
              <TextInput
                id="address-phone"
                label="Delivery contact phone"
                hint="Nigerian number starting with +234"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
              />
              {error ? <ErrorBanner message={error} /> : null}
              <div className="flex flex-wrap gap-small-spacing">
                <Button type="submit" variant="primary" disabled={isPending}>
                  {isPending ? "Saving..." : "Save address"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() => router.push("/dashboard")}
                >
                  Skip for now
                </Button>
              </div>
            </form>
          )
        ) : null}
      </div>
    </Card>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-small border border-error bg-error-container px-medium-spacing py-small-spacing"
    >
      <Text variant="body-small" className="text-on-error-container">
        {message}
      </Text>
    </div>
  );
}
