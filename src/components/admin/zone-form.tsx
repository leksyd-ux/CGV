"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { saveZoneAction } from "@/features/admin/delivery-actions";
import type { AdminZone } from "@/features/admin/delivery-types";
import { parseNairaToKobo } from "@/lib/money";

type ZoneFormProps = {
  zone?: AdminZone;
};

export function ZoneForm({ zone }: ZoneFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(zone?.name ?? "");
  const [feeNaira, setFeeNaira] = useState(
    zone ? (zone.feeKobo / 100).toFixed(2).replace(/\.00$/, "") : "0",
  );
  const [isActive, setIsActive] = useState(zone?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);
    setStatus(null);

    const feeKobo = parseNairaToKobo(feeNaira);
    if (feeKobo === null) {
      setError("Enter a valid delivery fee.");
      return;
    }

    startTransition(async () => {
      const result = await saveZoneAction({
        id: zone?.id,
        input: { name, feeKobo, isActive },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (!zone) {
        setName("");
        setFeeNaira("0");
        setIsActive(true);
        setStatus("Zone added with the five standard delivery slots.");
      } else {
        setStatus("Zone saved.");
      }
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-large-spacing"
    >
      {error ? (
        <div
          role="alert"
          className="rounded-medium bg-error-container px-base-spacing py-small-spacing font-body text-body-medium text-on-error-container"
        >
          {error}
        </div>
      ) : null}
      {status ? (
        <div role="status" aria-live="polite">
          <span className="font-body text-body-small text-success">
            {status}
          </span>
        </div>
      ) : null}

      <TextInput
        id="zone-name"
        label="Zone name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={100}
        required
      />
      <TextInput
        id="zone-fee"
        label="Delivery fee (₦)"
        inputMode="decimal"
        value={feeNaira}
        onChange={(event) => setFeeNaira(event.target.value)}
        required
      />
      <label className="flex min-h-[44px] items-center gap-small-spacing font-body text-body-medium text-text">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
          className="h-5 w-5"
        />
        Accept orders in this zone
      </label>

      <div className="flex flex-wrap gap-small-spacing">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : zone ? "Save zone" : "Add zone"}
        </Button>
      </div>
    </form>
  );
}
