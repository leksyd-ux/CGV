"use client";

// PLACEHOLDER(Q8): Nigerian SMS provider for Supabase Auth phone OTP is pending Q8 resolution.
import { useRef, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { TextInput } from "@/components/ui/input";
import { shakeInvalidFields } from "@/components/ui/invalid-feedback";
import { Text } from "@/components/ui/text";
import {
  getPhoneOtpAttemptsAction,
  requestPhoneOtpAction,
  verifyPhoneOtpAction,
} from "@/features/auth/actions";
import {
  requestPhoneOtpSchema,
  verifyPhoneOtpSchema,
} from "@/features/auth/schemas";
import { collectFieldErrors, type FieldErrors } from "@/lib/validation";

type VerifyPhoneFormProps = {
  currentPhone: string | null;
  isVerified: boolean;
};

export function VerifyPhoneForm({
  currentPhone,
  isVerified,
}: VerifyPhoneFormProps) {
  const formRef = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState(currentPhone ?? "+234");
  const [code, setCode] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [verified, setVerified] = useState(isVerified);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<string | null>(null);
  const [attemptStatus, setAttemptStatus] = useState<{
    attempts: number;
    maxAttempts: number;
    blockedUntil: string | null;
  } | null>(null);

  function clearFieldError(field: string) {
    setError(null);
    setFieldErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  async function handleRequestOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);

    const parsed = requestPhoneOtpSchema.safeParse({ phone });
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
      const res = await requestPhoneOtpAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setOtpRequested(true);
      setStatus("Enter the 6-digit verification code sent to your phone.");
    } finally {
      setIsPending(false);
    }
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);

    const parsed = verifyPhoneOtpSchema.safeParse({ phone, code });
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
      const res = await verifyPhoneOtpAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        const attempts = await getPhoneOtpAttemptsAction({
          phone: parsed.data.phone,
        });
        if (attempts.ok) {
          setAttemptStatus(attempts.data);
        }
        return;
      }
      setAttemptStatus(null);
      setVerified(true);
      setStatus("Phone number verified. You can now complete checkout.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card className="max-w-md">
      <div ref={formRef} className="flex flex-col gap-base-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <Heading as="h1" size="headline-medium">
            Verify phone number
          </Heading>
          <Text variant="body-medium" tone="muted">
            Required before completing a purchase. Placeholder until the
            Nigerian SMS provider (Q8) is connected in Supabase Auth.
          </Text>
        </div>

        {verified ? (
          <div className="flex flex-col gap-base-spacing">
            <div
              role="status"
              className="rounded-medium border border-success bg-success-container px-medium-spacing py-small-spacing"
            >
              <Text variant="body-small" tone="success">
                Verified number: {phone}
              </Text>
            </div>
            <ButtonLink href="/dashboard" variant="primary">
              Back to dashboard
            </ButtonLink>
          </div>
        ) : (
          <div className="flex flex-col gap-base-spacing">
            <form
              onSubmit={handleRequestOtp}
              className="flex flex-col gap-base-spacing"
              noValidate
            >
              <TextInput
                id="verify-phone-number"
                name="phone"
                type="tel"
                label="Nigerian mobile number"
                hint="Format: +234 followed by 10 digits"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  clearFieldError("phone");
                }}
                error={fieldErrors.phone}
                required
              />
              <Button type="submit" variant="primary" disabled={isPending}>
                {isPending ? "Sending code..." : "Send verification code"}
              </Button>
            </form>

            {otpRequested ? (
              <form
                onSubmit={handleVerifyOtp}
                className="flex flex-col gap-base-spacing border-t border-outline-variant pt-base-spacing"
                noValidate
              >
                <TextInput
                  id="verify-phone-otp"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  label="6-digit verification code"
                  value={code}
                  onChange={(event) => {
                    setCode(event.target.value);
                    clearFieldError("code");
                  }}
                  error={fieldErrors.code}
                  required
                />
                <Button type="submit" variant="primary" disabled={isPending}>
                  {isPending ? "Verifying..." : "Verify code"}
                </Button>
              </form>
            ) : null}

            {otpRequested && attemptStatus ? (
              <Text
                variant="body-small"
                tone={attemptStatus.blockedUntil ? "error" : "muted"}
              >
                {attemptStatus.blockedUntil
                  ? "Too many failed attempts. Wait for the 30-minute lock to expire."
                  : `Attempt ${attemptStatus.attempts} of ${attemptStatus.maxAttempts} used.`}
              </Text>
            ) : null}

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

            {status ? (
              <div
                role="status"
                className="rounded-medium border border-success bg-success-container px-medium-spacing py-small-spacing"
              >
                <Text variant="body-small" tone="success">
                  {status}
                </Text>
              </div>
            ) : null}

            <ButtonLink href="/dashboard" variant="secondary">
              Back to dashboard
            </ButtonLink>
          </div>
        )}
      </div>
    </Card>
  );
}
