import type { FormEvent } from "react";
import {
  OnboardingErrorBanner,
  StepActions,
  StepHeading,
} from "@/components/onboarding/onboarding-step-parts";
import { TextInput } from "@/components/ui/input";

type OnboardingNameStepProps = {
  name: string;
  onNameChange: (value: string) => void;
  fieldError?: string;
  error: string | null;
  isPending: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onBack: () => void;
  onSkip: () => void;
};

export function OnboardingNameStep({
  name,
  onNameChange,
  fieldError,
  error,
  isPending,
  onSubmit,
  onBack,
  onSkip,
}: OnboardingNameStepProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-base-spacing"
      noValidate
    >
      <StepHeading
        eyebrow="Step 3 of 4"
        title="Your name"
        description="Optional. Helps riders and support address you accurately."
      />

      <TextInput
        id="onboarding-name"
        name="name"
        type="text"
        autoComplete="name"
        label="Full name (optional)"
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
        error={fieldError}
      />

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
