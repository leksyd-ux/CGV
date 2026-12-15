import type { FormEvent } from "react";
import {
  OnboardingErrorBanner,
  StepActions,
  StepHeading,
} from "@/components/onboarding/onboarding-step-parts";
import { Text } from "@/components/ui/text";

type OnboardingMarketingStepProps = {
  marketingOptIn: boolean;
  onMarketingOptInChange: (checked: boolean) => void;
  error: string | null;
  isPending: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onBack: () => void;
  onSkip: () => void;
};

export function OnboardingMarketingStep({
  marketingOptIn,
  onMarketingOptInChange,
  error,
  isPending,
  onSubmit,
  onBack,
  onSkip,
}: OnboardingMarketingStepProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-base-spacing"
      noValidate
    >
      <StepHeading
        eyebrow="Step 2 of 4"
        title="Marketing updates"
        description="Order and delivery updates always reach you. Marketing is your choice."
      />

      <label className="flex min-h-[44px] cursor-pointer items-start gap-small-spacing rounded-medium border border-outline-variant bg-background p-base-spacing">
        <input
          id="marketing-opt-in"
          type="checkbox"
          checked={marketingOptIn}
          onChange={(event) => onMarketingOptInChange(event.target.checked)}
          className="mt-1 h-5 w-5 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
        />
        <span className="flex flex-col gap-extra-small-spacing">
          <span className="font-body text-body-medium text-text">
            Send me occasional menu and pantry updates by SMS or email.
          </span>
          <Text variant="body-small" tone="muted">
            Optional. Leave unchecked if you only want order and delivery
            updates.
          </Text>
        </span>
      </label>

      {error ? <OnboardingErrorBanner message={error} /> : null}

      <StepActions
        isPending={isPending}
        submitLabel="Continue"
        pendingLabel="Saving..."
        onBack={onBack}
        onSkip={onSkip}
      />
    </form>
  );
}
