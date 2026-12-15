"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { TextInput } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import {
  claimOwnerAccessAction,
  createFirstOwnerAction,
} from "@/features/auth/actions";

type OwnerSetupFormProps = {
  mode: "create" | "claim";
  email?: string | null;
  setupEnabled: boolean;
};

const LINK_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-medium font-body text-label-large text-secondary underline decoration-outline underline-offset-4 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export function OwnerSetupForm({
  mode,
  email = null,
  setupEnabled,
}: OwnerSetupFormProps) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isCreate = mode === "create";
  const canSubmit =
    setupEnabled &&
    token.trim().length > 0 &&
    (!isCreate || (accountEmail.trim().length > 0 && password.length > 0));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !canSubmit) return;

    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const result = isCreate
        ? await createFirstOwnerAction({
            token,
            email: accountEmail,
            password,
          })
        : await claimOwnerAccessAction({ token });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      if (
        "needsEmailConfirmation" in result.data &&
        result.data.needsEmailConfirmation
      ) {
        setNotice(
          "Owner account created. Check your email to confirm it, then sign in at the Admin link.",
        );
        return;
      }

      router.push(result.data.redirectTo);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  if (!setupEnabled) {
    return (
      <div className="flex flex-col gap-base-spacing">
        <p className="font-body text-label-medium uppercase text-text-muted">
          One-time setup
        </p>
        <Heading as="h1" size="headline-medium">
          Owner setup is disabled
        </Heading>
        <Text variant="body-medium" tone="muted">
          Add <code className="font-mono text-body-small">ADMIN_SETUP_TOKEN</code>{" "}
          to <code className="font-mono text-body-small">.env.local</code>,
          restart the app, then reload this page.
        </Text>
        <Link href="/sign-in" className={LINK_CLASSES}>
          Go to customer sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-large-spacing">
      <div className="flex flex-col gap-extra-small-spacing">
        <p className="font-body text-label-medium uppercase text-text-muted">
          One-time setup
        </p>
        <Heading as="h1" size="headline-medium">
          {isCreate ? "Create owner account" : "Claim owner access"}
        </Heading>
        <Text variant="body-medium" tone="muted">
          {isCreate
            ? "This creates the first SUPER_ADMIN account for the owner. It is available only until an owner exists."
            : `Use the setup code to make ${email ?? "this account"} the owner. This is available only until an owner exists.`}
        </Text>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-base-spacing"
        noValidate
      >
        <TextInput
          id="owner-setup-token"
          name="token"
          type="password"
          autoComplete="off"
          label="Owner setup code"
          value={token}
          onChange={(event) => {
            setToken(event.target.value);
            setError(null);
          }}
          required
          disabled={pending}
        />

        {isCreate ? (
          <>
            <TextInput
              id="owner-setup-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              label="Email address"
              placeholder="owner@example.com"
              value={accountEmail}
              onChange={(event) => {
                setAccountEmail(event.target.value);
                setError(null);
              }}
              required
              disabled={pending}
            />
            <TextInput
              id="owner-setup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              label="Password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError(null);
              }}
              required
              minLength={8}
              maxLength={128}
              disabled={pending}
            />
          </>
        ) : null}

        {error ? (
          <div
            role="alert"
            aria-live="assertive"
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
          disabled={pending || !canSubmit}
          className="mt-small-spacing w-full"
        >
          {pending
            ? "Working..."
            : isCreate
              ? "Create owner account"
              : "Claim owner access"}
        </Button>
      </form>

      {isCreate ? (
        <p className="font-body text-body-small text-text-muted">
          Already have an account? Sign in first, then open the Admin link to
          claim owner access.{" "}
          <Link href="/sign-in" className={LINK_CLASSES}>
            Sign in
          </Link>
        </p>
      ) : (
        <p className="font-body text-body-small text-text-muted">
          This is not the customer dashboard. After claiming, you will be taken
          to the admin panel.
        </p>
      )}
    </div>
  );
}
