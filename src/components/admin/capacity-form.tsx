"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { setCapacitiesAction } from "@/features/admin/delivery-actions";
import type { AdminCapacityRow } from "@/features/admin/delivery-types";

type CapacityFormProps = {
  zoneId: string;
  date: string;
  rows: AdminCapacityRow[];
};

export function CapacityForm({ zoneId, date, rows }: CapacityFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((row) => [row.windowId, String(row.capacity)])),
  );
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);
    setStatus(null);

    const entries = rows.map((row) => ({
      windowId: row.windowId,
      capacity: Number(values[row.windowId]),
    }));
    if (
      entries.some(
        (entry) => !Number.isInteger(entry.capacity) || entry.capacity < 0,
      )
    ) {
      setError("Enter a whole number for every slot.");
      return;
    }

    startTransition(async () => {
      const result = await setCapacitiesAction({ zoneId, date, entries });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStatus("Capacity saved.");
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

      <div className="flex flex-col gap-small-spacing">
        {rows.map((row) => {
          const capacity = Number(values[row.windowId]);
          const remaining = Number.isFinite(capacity)
            ? Math.max(0, capacity - row.reserved)
            : 0;
          return (
            <div
              key={row.windowId}
              className="grid gap-small-spacing rounded-medium bg-surface-variant p-base-spacing sm:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] sm:items-end"
            >
              <div className="flex flex-col gap-extra-small-spacing">
                <span className="font-body text-label-large text-text">
                  {row.label}
                </span>
                <span className="font-body text-body-small text-text-muted">
                  {row.startTime}–{row.endTime} · {row.reserved} reserved ·{" "}
                  {remaining} remaining
                </span>
              </div>
              <TextInput
                id={`capacity-${row.windowId}`}
                label="Capacity"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={values[row.windowId] ?? "0"}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    [row.windowId]: event.target.value,
                  }))
                }
                required
              />
            </div>
          );
        })}
      </div>

      <div>
        <Button type="submit" disabled={pending || rows.length === 0}>
          {pending ? "Saving capacity..." : "Save capacity"}
        </Button>
      </div>
    </form>
  );
}
