"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import {
  resendEmailVerificationCodeAction,
  verifyEmailCodeAction,
} from "@/features/auth/actions";

export function EmailVerificationPill({ email }: { email: string | null }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<"verify" | "resend" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleVerify() {
    if (pending) return;
    setPending("verify");
    setError(null);
    setNotice(null);
    try {
      const res = await verifyEmailCodeAction({ email: email ?? undefined, code });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice("Email verified.");
      if (res.data.redirectTo) {
        router.push(res.data.redirectTo);
      }
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  async function handleResend() {
    if (pending) return;
    setPending("resend");
    setError(null);
    setNotice(null);
    try {
      const res = await resendEmailVerificationCodeAction(email ? { email } : undefined);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice("A new code was sent to your email.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-small-spacing rounded-large border border-outline-variant bg-surface px-large-spacing py-base-spacing shadow-level-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-small-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <Text variant="title-small">Verify your email</Text>
          <Text variant="body-small" tone="muted">
            {email
              ? `Enter the code sent to ${email} to verify your account.`
              : "Enter the code sent to your email to verify your account."}
          </Text>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={handleResend}
          disabled={pending !== null}
        >
          {pending === "resend" ? "Sending..." : "Resend code"}
        </Button>
      </div>

      <div className="flex flex-col gap-small-spacing sm:flex-row sm:items-end">
        <div className="w-full sm:max-w-[220px]">
          <TextInput
            id="email-verification-code"
            name="code"
            label="Verification code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="8-digit code"
            disabled={pending !== null}
          />
        </div>
        <Button
          type="button"
          variant="primary"
          onClick={handleVerify}
          disabled={pending !== null || code.trim().length < 6}
        >
          {pending === "verify" ? "Verifying..." : "Verify email"}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="font-body text-body-small text-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <Text variant="body-small" tone="success">
          {notice}
        </Text>
      ) : null}
    </div>
  );
}
