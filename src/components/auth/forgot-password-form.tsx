"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { TextInput } from "@/components/ui/input";
import { shakeInvalidFields } from "@/components/ui/invalid-feedback";
import { Text } from "@/components/ui/text";
import { requestPasswordResetAction } from "@/features/auth/actions";
import { forgotPasswordSchema } from "@/features/auth/schemas";
import { collectFieldErrors, type FieldErrors } from "@/lib/validation";

export function ForgotPasswordForm() {
  const formRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      const { fieldErrors: errors, formError } = collectFieldErrors(
        parsed.error.issues,
      );
      setFieldErrors(errors);
      setError(formError);
      requestAnimationFrame(() => shakeInvalidFields(formRef.current));
      return;
    }
    setFieldErrors({});

    setIsPending(true);
    try {
      const res = await requestPasswordResetAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSent(true);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div ref={formRef} className="w-full">
      <div className="flex flex-col gap-large-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <p className="font-body text-label-medium uppercase text-text-muted">
            Password help
          </p>
          <Heading as="h1" size="headline-medium">
            Reset your password
          </Heading>
          <Text variant="body-medium" tone="muted">
            Enter your email and we&apos;ll send you a link to set a new
            password.
          </Text>
        </div>

        {sent ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-medium border border-success bg-success-container px-medium-spacing py-base-spacing"
          >
            <Text variant="body-medium" tone="success">
              If an account exists for{" "}
              <span className="font-bold">{email}</span>, a password reset link
              has been sent. Check your inbox and spam folder.
            </Text>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-base-spacing"
            noValidate
          >
            <TextInput
              id="reset-email"
              name="email"
              type="email"
              autoComplete="email"
              label="Email address"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
                setFieldErrors({});
              }}
              error={fieldErrors.email}
              required
              disabled={isPending}
            />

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

            <Button
              type="submit"
              variant="primary"
              disabled={isPending}
              className="mt-small-spacing w-full"
            >
              {isPending ? "Sending link..." : "Send reset link"}
            </Button>
          </form>
        )}

        <div className="border-t border-outline-variant pt-base-spacing">
          <Link
            href="/sign-in"
            className="inline-flex min-h-[44px] items-center rounded-medium font-body text-label-large text-secondary underline decoration-outline underline-offset-4 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
