import type { FormEvent } from "react";
import {
  OnboardingErrorBanner,
  StepActions,
  StepHeading,
} from "@/components/onboarding/onboarding-step-parts";
import { Text } from "@/components/ui/text";

type OnboardingPrivacyStepProps = {
  privacyChecked: boolean;
  onPrivacyCheckedChange: (checked: boolean) => void;
  error: string | null;
  isPending: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSkip: () => void;
};

export function OnboardingPrivacyStep({
  privacyChecked,
  onPrivacyCheckedChange,
  error,
  isPending,
  onSubmit,
  onSkip,
}: OnboardingPrivacyStepProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-base-spacing"
      noValidate
    >
      <StepHeading
        eyebrow="Step 1 of 4"
        title="Privacy notice"
        description="We keep this short and only collect what your orders need."
      />

      <div className="flex flex-col gap-small-spacing">
        <Text variant="body-medium">
          We collect only the details needed to run your orders: your email,
          your Nigerian phone number when verified, your name, your delivery
          addresses, your order history, and your payment reference.
        </Text>
        <Text variant="body-medium" tone="muted">
          We never store card details. Order records are kept as required by
          law, and you can request access, correction, or deletion of your
          personal data at any time.
        </Text>
      </div>

      <label className="flex min-h-[44px] cursor-pointer items-start gap-small-spacing">
        <input
          id="privacy-ack"
          type="checkbox"
          checked={privacyChecked}
          aria-invalid={error && !privacyChecked ? true : undefined}
          onChange={(event) => onPrivacyCheckedChange(event.target.checked)}
          className={`mt-1 h-5 w-5 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 ${
            error && !privacyChecked ? "ring-2 ring-error ring-offset-2" : ""
          }`}
        />
        <span className="font-body text-body-medium text-text">
          I have read and acknowledge this privacy notice.
        </span>
      </label>

      {error ? <OnboardingErrorBanner message={error} /> : null}

      <StepActions
        isPending={isPending}
        submitLabel="Continue"
        pendingLabel="Saving..."
        submitDisabled={!privacyChecked}
        onSkip={onSkip}
        skipLabel="Skip for now"
      />
    </form>
  );
}
