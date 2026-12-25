"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type ConfirmModalProps = {
  title: string;
  description: string;
  confirmLabel: string;
  triggerLabel: string;
  triggerVariant?: "primary" | "secondary";
  disabled?: boolean;
  onConfirm: () => void | Promise<void>;
};

export function ConfirmModal({
  title,
  description,
  confirmLabel,
  triggerLabel,
  triggerVariant = "secondary",
  disabled = false,
  onConfirm,
}: ConfirmModalProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    if (pending) return;
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={triggerVariant}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {triggerLabel}
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-base-spacing"
        >
          <div className="w-full max-w-md rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-3">
            <h2 className="font-display text-title-large text-text">{title}</h2>
            <p className="mt-small-spacing font-body text-body-medium text-text-muted">
              {description}
            </p>
            <div className="mt-large-spacing flex flex-wrap justify-end gap-small-spacing">
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={pending}
                onClick={handleConfirm}
              >
                {pending ? "Working..." : confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
