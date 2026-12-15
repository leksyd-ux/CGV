"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/text-area";
import { TextInput } from "@/components/ui/input";
import { createIncidentAction } from "@/features/admin/operations-actions";

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function IncidentForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [occurredAt, setOccurredAt] = useState(todayKey);
  const [description, setDescription] = useState("");
  const [actionTaken, setActionTaken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);
    setStatus(null);

    startTransition(async () => {
      const result = await createIncidentAction({
        occurredAt,
        description,
        actionTaken,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDescription("");
      setActionTaken("");
      setStatus("Incident recorded.");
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
        id="incident-date"
        label="Date"
        type="date"
        value={occurredAt}
        onChange={(event) => setOccurredAt(event.target.value)}
        required
      />
      <TextArea
        id="incident-description"
        label="What happened"
        hint="Do not include customer names, phone numbers, or addresses."
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        maxLength={4000}
        required
      />
      <TextArea
        id="incident-action"
        label="Action taken"
        value={actionTaken}
        onChange={(event) => setActionTaken(event.target.value)}
        maxLength={4000}
        required
      />

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Record incident"}
        </Button>
      </div>
    </form>
  );
}
