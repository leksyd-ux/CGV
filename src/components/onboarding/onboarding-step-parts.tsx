import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type StepHeadingProps = {
  eyebrow: string;
  title: string;
  description?: string;
};

export function StepHeading({ eyebrow, title, description }: StepHeadingProps) {
  return (
    <div className="flex flex-col gap-extra-small-spacing">
      <Text variant="label-small" tone="muted">
        {eyebrow}
      </Text>
      <Heading as="h1" size="headline-medium">
        {title}
      </Heading>
      {description ? (
        <Text variant="body-medium" tone="muted">
          {description}
        </Text>
      ) : null}
    </div>
  );
}

export function OnboardingErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
    >
      <Text variant="body-small" className="text-on-error-container">
        {message}
      </Text>
    </div>
  );
}

type StepActionsProps = {
  isPending: boolean;
  submitLabel: string;
  pendingLabel: string;
  submitDisabled?: boolean;
  onBack?: () => void;
  onSkip: () => void;
  skipLabel?: string;
  backLabel?: string;
};

export function StepActions({
  isPending,
  submitLabel,
  pendingLabel,
  submitDisabled = false,
  onBack,
  onSkip,
  skipLabel = "Skip",
  backLabel = "Back",
}: StepActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-small-spacing">
      {onBack ? (
        <Button
          type="button"
          variant="secondary"
          disabled={isPending}
          onClick={onBack}
        >
          {backLabel}
        </Button>
      ) : null}
      <div className="ml-auto flex flex-wrap items-center gap-small-spacing">
        <Button
          type="button"
          variant="secondary"
          disabled={isPending}
          onClick={onSkip}
        >
          {skipLabel}
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={isPending || submitDisabled}
        >
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </div>
  );
}
