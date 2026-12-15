"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { PasswordRequirements } from "@/components/auth/password-requirements";
import { Button } from "@/components/ui/button";
import {
  FIELD_TRANSITION_CLASSES,
  fieldStateClasses,
  resolveFieldState,
} from "@/components/ui/field-state";
import { Heading } from "@/components/ui/heading";
import { shakeInvalidFields } from "@/components/ui/invalid-feedback";
import { Text } from "@/components/ui/text";
import { resetPasswordAction } from "@/features/auth/actions";
import { passwordSchema, resetPasswordSchema } from "@/features/auth/schemas";

export function ResetPasswordForm() {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordRequirements, setShowPasswordRequirements] =
    useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState({
    password: false,
    confirmPassword: false,
  });

  const passwordValidation = passwordSchema.safeParse(password);
  const passwordValid = passwordValidation.success;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const isFormValid = passwordValid && passwordsMatch;
  const passwordError =
    touched.password && !passwordValidation.success
      ? (passwordValidation.error.issues[0]?.message ?? "Enter a password.")
      : null;
  const confirmError =
    touched.confirmPassword && !passwordsMatch
      ? confirmPassword.length === 0
        ? "Confirm your new password."
        : "Passwords do not match."
      : null;
  const confirmValid = passwordsMatch && passwordValid;

  function handleFieldBlur(field: "password" | "confirmPassword") {
    setTouched((previous) => ({ ...previous, [field]: true }));
    const fieldValid = field === "password" ? passwordValid : passwordsMatch;
    if (!fieldValid) {
      requestAnimationFrame(() => shakeInvalidFields(formRef.current));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setError(null);

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setTouched({ password: true, confirmPassword: true });
      setError(
        parsed.error.issues[0]?.message ?? "Check the highlighted fields.",
      );
      requestAnimationFrame(() => shakeInvalidFields(formRef.current));
      return;
    }

    setIsPending(true);
    try {
      const res = await resetPasswordAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(res.data.redirectTo);
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div ref={formRef} className="w-full">
      <div className="flex flex-col gap-large-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <p className="font-body text-label-medium uppercase text-text-muted">
            Secure your account
          </p>
          <Heading as="h1" size="headline-medium">
            Set a new password
          </Heading>
          <Text variant="body-medium" tone="muted">
            Choose a strong password you haven&apos;t used before.
          </Text>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-base-spacing"
          noValidate
        >
          <div className="flex flex-col gap-extra-small-spacing">
            <label
              htmlFor="new-password"
              className="font-body text-label-large text-text"
            >
              New password
            </label>
            <div className="relative">
              <input
                id="new-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onFocus={() => setShowPasswordRequirements(true)}
                onBlur={() => handleFieldBlur("password")}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setShowPasswordRequirements(true);
                  setError(null);
                }}
                required
                disabled={isPending}
                minLength={8}
                maxLength={128}
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={
                  [
                    passwordError ? "new-password-error" : null,
                    showPasswordRequirements
                      ? "new-password-requirements"
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                className={`min-h-[44px] w-full rounded-medium border bg-background px-medium-spacing py-small-spacing pr-[88px] font-body text-body-medium text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:bg-disabled-fill disabled:text-disabled-text ${FIELD_TRANSITION_CLASSES} ${fieldStateClasses(
                  resolveFieldState(Boolean(passwordError), passwordValid),
                )}`}
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                disabled={isPending}
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-0 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-medium px-small-spacing font-body text-label-medium text-secondary hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:text-disabled-text"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {showPasswordRequirements ? (
              <PasswordRequirements
                id="new-password-requirements"
                password={password}
              />
            ) : null}
            {passwordError ? (
              <p
                id="new-password-error"
                role="alert"
                className="font-body text-body-small text-error"
              >
                {passwordError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-extra-small-spacing">
            <label
              htmlFor="confirm-password"
              className="font-body text-label-large text-text"
            >
              Confirm new password
            </label>
            <input
              id="confirm-password"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onBlur={() => handleFieldBlur("confirmPassword")}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setError(null);
              }}
              required
              disabled={isPending}
              minLength={8}
              maxLength={128}
              aria-invalid={confirmError ? true : undefined}
              aria-describedby={
                confirmError ? "confirm-password-error" : undefined
              }
              className={`min-h-[44px] w-full rounded-medium border bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:bg-disabled-fill disabled:text-disabled-text ${FIELD_TRANSITION_CLASSES} ${fieldStateClasses(
                resolveFieldState(Boolean(confirmError), confirmValid),
              )}`}
              placeholder="Re-enter your password"
            />
            {confirmError ? (
              <p
                id="confirm-password-error"
                role="alert"
                className="font-body text-body-small text-error"
              >
                {confirmError}
              </p>
            ) : null}
          </div>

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
            disabled={isPending || !isFormValid}
            className="mt-small-spacing w-full"
          >
            {isPending ? "Updating password..." : "Update password"}
          </Button>
        </form>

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
