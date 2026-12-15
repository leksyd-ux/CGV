"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { saveAreaAction } from "@/features/admin/delivery-actions";
import type { AdminArea } from "@/features/admin/delivery-types";

export function AreaManager({
  zoneId,
  initialAreas,
}: {
  zoneId: string;
  initialAreas: AdminArea[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);
    startTransition(async () => {
      const result = await saveAreaAction({
        input: { zoneId, name, isActive: true },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setName("");
      setStatus("Area added.");
      router.refresh();
    });
  }

  function toggleArea(area: AdminArea) {
    setError(null);
    setStatus(null);
    startTransition(async () => {
      const result = await saveAreaAction({
        id: area.id,
        input: {
          zoneId: area.zoneId,
          name: area.name,
          isActive: !area.isActive,
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStatus(area.isActive ? "Area deactivated." : "Area activated.");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-base-spacing">
      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-small-spacing sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <TextInput
            id="area-name"
            label="Add Local Government Area"
            placeholder="e.g. Ikeja"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
            disabled={pending}
            required
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          disabled={pending || name.trim().length < 2}
        >
          {pending ? "Adding..." : "Add LGA"}
        </Button>
      </form>

      {error ? (
        <div role="alert">
          <Text variant="body-small" tone="error">
            {error}
          </Text>
        </div>
      ) : null}
      {status ? (
        <div role="status">
          <Text variant="body-small" tone="success">
            {status}
          </Text>
        </div>
      ) : null}

      {initialAreas.length === 0 ? (
        <Text variant="body-medium" tone="muted">
          No LGAs yet. Customers can still use free-text area until you add
          coverage LGAs.
        </Text>
      ) : (
        <ul className="flex flex-col divide-y divide-outline-variant rounded-medium border border-outline-variant">
          {initialAreas.map((area) => (
            <li
              key={area.id}
              className="flex flex-wrap items-center justify-between gap-small-spacing px-base-spacing py-small-spacing"
            >
              <div className="flex flex-col gap-extra-small-spacing">
                <span className="font-body text-label-large text-text">
                  {area.name}
                </span>
                <span className="font-body text-body-small text-text-muted">
                  {area.isActive ? "Active" : "Inactive"} ·{" "}
                  {area.addressCount}{" "}
                  {area.addressCount === 1 ? "address" : "addresses"}
                </span>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => toggleArea(area)}
                disabled={pending}
              >
                {area.isActive ? "Deactivate" : "Activate"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
