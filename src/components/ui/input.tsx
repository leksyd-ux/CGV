import type { InputHTMLAttributes } from "react";
import {
  FIELD_TRANSITION_CLASSES,
  fieldStateClasses,
  resolveFieldState,
} from "@/components/ui/field-state";

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  valid?: boolean;
};

export function TextInput({
  id,
  label,
  error,
  hint,
  valid = false,
  className = "",
  ...props
}: TextInputProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");
  const stateClasses = fieldStateClasses(
    resolveFieldState(Boolean(error), valid),
  );

  return (
    <div className="flex flex-col gap-extra-small-spacing">
      <label htmlFor={id} className="font-body text-label-large text-text">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="font-body text-body-small text-text-muted">
          {hint}
        </p>
      ) : null}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`min-h-[44px] w-full rounded-medium border bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:bg-disabled-fill disabled:text-disabled-text ${FIELD_TRANSITION_CLASSES} ${stateClasses} ${className}`.trim()}
        {...props}
      />
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="font-body text-body-small text-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
