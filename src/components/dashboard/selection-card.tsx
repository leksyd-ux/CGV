import type { ReactNode } from "react";
import { CheckIcon } from "@/components/ui/icons";

type SelectionCardProps = {
  name: string;
  title: string;
  description?: string;
  meta?: string;
  icon?: ReactNode;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
};

/** Radio card pattern: the whole card is the label, the input drives ARIA. */
export function SelectionCard({
  name,
  title,
  description,
  meta,
  icon,
  selected,
  disabled = false,
  onSelect,
}: SelectionCardProps) {
  return (
    <label
      className={`flex h-full cursor-pointer items-start gap-base-spacing rounded-medium border p-base-spacing transition-colors focus-within:ring-2 focus-within:ring-focus focus-within:ring-offset-2 focus-within:ring-offset-background ${
        selected
          ? "border-text bg-surface"
          : "border-outline-variant bg-surface hover:bg-surface-variant"
      } ${disabled ? "cursor-not-allowed bg-disabled-fill" : ""}`}
    >
      <input
        type="radio"
        name={name}
        checked={selected}
        onChange={onSelect}
        disabled={disabled}
        className="sr-only"
      />
      {icon ? (
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-small bg-surface-variant text-on-surface-variant"
        >
          {icon}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-extra-small-spacing">
        <span className="font-body text-title-small text-text">{title}</span>
        {description ? (
          <span className="font-body text-body-small text-text-muted">
            {description}
          </span>
        ) : null}
        {meta ? (
          <span className="font-body text-label-small text-text-muted">
            {meta}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          selected
            ? "border-primary bg-primary text-on-primary"
            : "border-outline"
        }`}
      >
        {selected ? <CheckIcon className="h-3.5 w-3.5" /> : null}
      </span>
    </label>
  );
}
