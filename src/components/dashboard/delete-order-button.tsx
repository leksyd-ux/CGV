"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DashboardModal } from "@/components/dashboard/dashboard-modal";
import { Button } from "@/components/ui/button";
import { TrashIcon } from "@/components/ui/icons";
import { Text } from "@/components/ui/text";
import { deleteUnpaidOrderAction } from "@/features/orders/actions";

type DeleteOrderButtonProps = {
  orderId: string;
  orderNumber: string;
  redirectOnDelete?: boolean;
};

export function DeleteOrderButton({
  orderId,
  orderNumber,
  redirectOnDelete = false,
}: DeleteOrderButtonProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirmDelete() {
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const result = await deleteUnpaidOrderAction({ orderId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setConfirmOpen(false);
      if (redirectOnDelete) {
        router.push("/orders?removed=1");
        router.refresh();
        return;
      }
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setConfirmOpen(true);
        }}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-extra-small-spacing rounded-full border border-outline-variant bg-background px-base-spacing py-small-spacing font-body text-label-large text-error transition-colors hover:border-error hover:bg-error-container hover:text-on-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        <TrashIcon className="h-4 w-4 shrink-0" />
        <span>Delete order</span>
      </button>

      <DashboardModal
        open={confirmOpen}
        onClose={() => {
          if (!pending) setConfirmOpen(false);
        }}
        title="Delete unpaid order?"
        description={`Order ${orderNumber} has not been paid yet.`}
      >
        <div className="flex flex-col gap-large-spacing">
          <Text variant="body-medium" tone="muted">
            If you decide not to pay, deleting this order cancels the checkout
            hold and removes it from your Orders page.
          </Text>

          {error ? (
            <div
              role="alert"
              className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
            >
              <Text variant="body-small" className="text-on-error-container">
                {error}
              </Text>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-small-spacing">
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => setConfirmOpen(false)}
            >
              Keep order
            </Button>
            <button
              type="button"
              disabled={pending}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-small-spacing rounded-medium bg-error px-extra-large-spacing py-small-spacing font-body text-label-large text-on-error shadow-level-1 transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:bg-disabled-fill disabled:text-disabled-text"
            >
              <TrashIcon className="h-4 w-4 shrink-0" />
              <span>{pending ? "Deleting..." : "Delete order"}</span>
            </button>
          </div>
        </div>
      </DashboardModal>
    </>
  );
}
