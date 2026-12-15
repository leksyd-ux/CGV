"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { grantAdminAccessAction } from "@/features/admin/staff-actions";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { Text } from "@/components/ui/text";

export function GrantAdminForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const res = await grantAdminAccessAction({ email });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice(
        `${res.data.email} now has admin access. They can sign in at the Admin link.`,
      );
      setEmail("");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing">
      <div className="flex flex-col gap-extra-small-spacing">
        <Text variant="title-medium">Grant admin access</Text>
        <Text variant="body-small" tone="muted">
          The person must first create a normal K&amp;P account at{" "}
          <Link
            href="/sign-up"
            className="text-secondary underline decoration-outline underline-offset-4 hover:text-on-surface"
          >
            sign up
          </Link>
          . This only changes their role; it never creates or stores a password.
        </Text>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-base-spacing">
        <TextInput
          id="grant-admin-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          label="Account email"
          placeholder="person@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(null);
            setNotice(null);
          }}
          required
          disabled={pending}
        />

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

        {notice ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-medium border border-success bg-success-container px-medium-spacing py-small-spacing"
          >
            <Text variant="body-small" tone="success">
              {notice}
            </Text>
          </div>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          disabled={pending || email.trim().length === 0}
          className="w-full"
        >
          {pending ? "Granting..." : "Grant admin access"}
        </Button>
      </form>
    </div>
  );
}
