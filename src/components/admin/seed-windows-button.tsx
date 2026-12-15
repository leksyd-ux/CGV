"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { seedWindowsAction } from "@/features/admin/delivery-actions";

export function SeedWindowsButton({ zoneId }: { zoneId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick(): void {
    setError(null);
    startTransition(async () => {
      const result = await seedWindowsAction({ zoneId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-extra-small-spacing">
      <Button
        type="button"
        variant="secondary"
        onClick={handleClick}
        disabled={pending}
      >
        {pending ? "Adding slots..." : "Add standard 2-hour slots"}
      </Button>
      {error ? (
        <span role="alert" className="font-body text-body-small text-error">
          {error}
        </span>
      ) : null}
    </div>
  );
}
