import { Text } from "@/components/ui/text";
import type { OnboardingStep } from "@/features/onboarding/service";

const STEPS = [
  { step: 1, label: "Privacy" },
  { step: 2, label: "Updates" },
  { step: 3, label: "Name" },
  { step: 4, label: "Address" },
] as const satisfies ReadonlyArray<{
  step: OnboardingStep;
  label: string;
}>;

type OnboardingProgressProps = {
  step: OnboardingStep;
};

export function OnboardingProgress({ step }: OnboardingProgressProps) {
  const percent = Math.round((step / STEPS.length) * 100);

  return (
    <div className="flex flex-col gap-small-spacing">
      <div className="flex items-center justify-between gap-small-spacing">
        <Text variant="label-small" tone="muted">
          Setup progress
        </Text>
        <Text variant="label-small" tone="muted">
          {step} of {STEPS.length}
        </Text>
      </div>

      <div
        role="progressbar"
        aria-label="Onboarding progress"
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={step}
        aria-valuetext={`Step ${step} of ${STEPS.length}`}
        className="h-2 w-full overflow-hidden rounded-full bg-surface-variant"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ol className="flex flex-col gap-extra-small-spacing">
        {STEPS.map((item) => {
          const isActive = item.step === step;
          const isComplete = item.step < step;

          return (
            <li
              key={item.step}
              aria-current={isActive ? "step" : undefined}
              className="flex items-center gap-small-spacing"
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-body text-label-small ${
                  isActive
                    ? "bg-primary text-on-primary"
                    : isComplete
                      ? "bg-success text-on-success"
                      : "bg-surface-variant text-text-muted"
                }`}
              >
                {isComplete ? "✓" : item.step}
              </span>
              <Text
                variant="body-small"
                tone={isActive ? "default" : "muted"}
                className={isActive ? "font-bold" : ""}
              >
                {item.label}
              </Text>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
