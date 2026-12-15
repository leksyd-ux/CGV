"use client";

type QuantityStepperProps = {
  value: number;
  max: number;
  min?: number;
  label: string;
  onChange: (value: number) => void;
  disabled?: boolean;
};

export function QuantityStepper({
  value,
  max,
  min = 1,
  label,
  onChange,
  disabled = false,
}: QuantityStepperProps) {
  return (
    <div
      className="inline-flex items-center gap-extra-small-spacing"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-medium border border-outline bg-surface font-body text-title-small text-text transition-colors hover:bg-surface-variant disabled:cursor-not-allowed disabled:bg-disabled-fill disabled:text-disabled-text"
      >
        −
      </button>
      <span
        aria-live="polite"
        className="min-w-8 text-center font-body text-title-small text-text"
      >
        {value}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-medium border border-outline bg-surface font-body text-title-small text-text transition-colors hover:bg-surface-variant disabled:cursor-not-allowed disabled:bg-disabled-fill disabled:text-disabled-text"
      >
        +
      </button>
    </div>
  );
}
