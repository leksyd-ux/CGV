"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { requestAccountDeletionAction } from "@/features/privacy/actions";

export function DeleteAccountForm() {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await requestAccountDeletionAction({ confirmation });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push("/?account_deleted=1");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-base-spacing">
      <TextInput
        id="delete-account-confirmation"
        name="confirmation"
        label="Type DELETE to confirm"
        hint="This removes your profile, addresses, cart, and notifications."
        value={confirmation}
        onChange={(event) => {
          setConfirmation(event.target.value);
          setError(null);
        }}
        error={error ?? undefined}
        required
        disabled={pending}
      />
      <div>
        <Button type="submit" variant="secondary" disabled={pending || confirmation !== "DELETE"}>
          {pending ? "Deleting..." : "Delete my account"}
        </Button>
      </div>
      <Text variant="body-small" tone="muted">
        Order and payment records are kept for six years as required by law.
      </Text>
    </form>
  );
}
