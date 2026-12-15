"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type DashboardModalProps = {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  size?: "default" | "wide";
  variant?: "modal" | "drawer";
};

export function DashboardModal({
  open,
  title,
  description,
  onClose,
  children,
  size = "default",
  variant = "modal",
}: DashboardModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={onClose}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className={`dashboard-modal ${
        variant === "drawer"
          ? "m-0 ml-auto h-full max-h-none w-full max-w-lg rounded-none border-l border-outline-variant"
          : `w-[calc(100vw-2rem)] ${
              size === "wide" ? "max-w-6xl" : "max-w-3xl"
            } max-h-[88vh] rounded-large border`
      } overflow-hidden border-outline-variant bg-background p-0 text-text shadow-level-2`}
    >
      <div
        className={`flex flex-col ${
          variant === "drawer" ? "h-full max-h-none" : "max-h-[88vh]"
        }`}
      >
        <header className="flex items-start justify-between gap-base-spacing border-b border-outline-variant bg-surface px-extra-large-spacing py-large-spacing">
          <div className="flex flex-col gap-extra-small-spacing">
            <Heading as="h2" size="headline-small">
              {title}
            </Heading>
            {description ? (
              <Text variant="body-medium" tone="muted">
                {description}
              </Text>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-medium border border-outline bg-surface font-body text-title-large text-text transition-colors hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            ×
          </button>
        </header>
        <div className="overflow-y-auto px-extra-large-spacing py-large-spacing">
          {open ? children : null}
        </div>
      </div>
    </dialog>
  );
}
