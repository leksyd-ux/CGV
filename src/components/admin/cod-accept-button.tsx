"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { acceptCodOrderAction } from "@/features/checkout/actions";

export function CodAcceptButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick(): void {
    setError(null);
    startTransition(async () => {
      const result = await acceptCodOrderAction({ orderId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-extra-small-spacing">
      <Button type="button" onClick={handleClick} disabled={pending}>
        {pending ? "Accepting..." : "Accept COD"}
      </Button>
      {error ? (
        <span role="alert" className="font-body text-body-small text-error">
          {error}
        </span>
      ) : null}
    </div>
  );
}
