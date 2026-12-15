import type { TextareaHTMLAttributes } from "react";

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  hint?: string;
};

export function TextArea({
  id,
  label,
  hint,
  className = "",
  rows = 3,
  ...props
}: TextAreaProps) {
  const hintId = hint ? `${id}-hint` : undefined;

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
      <textarea
        id={id}
        rows={rows}
        aria-describedby={hintId}
        className={`w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background ${className}`.trim()}
        {...props}
      />
    </div>
  );
}
