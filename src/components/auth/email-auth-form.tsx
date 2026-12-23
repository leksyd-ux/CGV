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
import { TextInput } from "@/components/ui/input";
import { shakeInvalidFields } from "@/components/ui/invalid-feedback";
import { Text } from "@/components/ui/text";
import {
  resendEmailVerificationAction,
  signInWithEmailAction,
  signUpWithEmailAction,
  verifyEmailCodeAction,
} from "@/features/auth/actions";
import {
  emailPasswordSchema,
  forgotPasswordSchema,
  signInSchema,
} from "@/features/auth/schemas";
import type { AuthMode } from "@/features/auth/types";
import type { Result } from "@/lib/result";

type SignInAction = (
  raw: unknown,
) => Promise<Result<{ redirectTo: string }>>;

const SWITCH_LINK_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-medium font-body text-label-large text-secondary underline decoration-outline underline-offset-4 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

type EmailAuthFormProps = {
  mode: AuthMode;
  initialError?: string | null;
  initialNotice?: string | null;
  onSwitchMode?: (mode: AuthMode) => void;
  signInAction?: SignInAction;
  showModeSwitch?: boolean;
};

export function EmailAuthForm({
  mode,
  initialError = null,
  initialNotice = null,
  onSwitchMode,
  signInAction = signInWithEmailAction,
  showModeSwitch = true,
}: EmailAuthFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordRequirements, setShowPasswordRequirements] =
    useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [infoMessage, setInfoMessage] = useState<string | null>(initialNotice);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [showResend, setShowResend] = useState(
    Boolean(initialError && /confirm|not confirmed|verification code/i.test(initialError)),
  );
  const [resendPending, setResendPending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const [verificationCode, setVerificationCode] = useState("");
  const [verifyPending, setVerifyPending] = useState(false);

  const isSignIn = mode === "sign-in";
  const emailSchema = isSignIn
    ? signInSchema.shape.email
    : emailPasswordSchema.shape.email;
  const passwordFieldSchema = isSignIn
    ? signInSchema.shape.password
    : emailPasswordSchema.shape.password;
  const emailValidation = emailSchema.safeParse(email);
  const passwordValidation = passwordFieldSchema.safeParse(password);
  const emailValid = emailValidation.success;
  const passwordValid = passwordValidation.success;
  const isFormValid = emailValid && passwordValid;
  const emailError =
    touched.email && !emailValidation.success
      ? (emailValidation.error.issues[0]?.message ?? "Enter a valid email.")
      : null;
  const passwordError =
    touched.password && !passwordValidation.success
      ? (passwordValidation.error.issues[0]?.message ?? "Enter a password.")
      : null;

  function handleFieldBlur(field: "email" | "password") {
    setTouched((previous) => ({ ...previous, [field]: true }));
    const fieldValid = field === "email" ? emailValid : passwordValid;
    if (!fieldValid) {
      requestAnimationFrame(() => shakeInvalidFields(formRef.current));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setError(null);
    setInfoMessage(null);

    const schema = isSignIn ? signInSchema : emailPasswordSchema;
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      setTouched({ email: true, password: true });
      setError(
        parsed.error.issues[0]?.message ?? "Check the highlighted fields.",
      );
      requestAnimationFrame(() => shakeInvalidFields(formRef.current));
      return;
    }

    setIsPending(true);

    try {
      if (isSignIn) {
        const res = await signInAction(parsed.data);
        if (!res.ok) {
          setError(res.error);
          if (/confirm|not confirmed|verification code/i.test(res.error)) {
            setShowResend(true);
          }
          return;
        }
        router.push(res.data.redirectTo);
        router.refresh();
        return;
      }

      const res = await signUpWithEmailAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }

      if (res.data.needsEmailConfirmation) {
        setInfoMessage(
          "Account created. Enter the verification code sent to your email, then sign in.",
        );
        setShowResend(true);
        setPassword("");
        setTouched({ email: false, password: false });
        setShowPasswordRequirements(false);
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  async function handleResend() {
    if (resendPending) return;
    setResendMessage(null);
    setError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Enter a valid email address.",
      );
      return;
    }

    setResendPending(true);
    try {
      const res = await resendEmailVerificationAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResendMessage(
        "Verification code sent. Check your inbox and spam folder.",
      );
    } finally {
      setResendPending(false);
    }
  }

  async function handleVerifyCode() {
    if (verifyPending) return;
    setError(null);
    setResendMessage(null);
    const parsedEmail = forgotPasswordSchema.safeParse({ email });
    if (!parsedEmail.success) {
      setError(parsedEmail.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }
    if (verificationCode.trim().length < 6) {
      setError("Enter the code from your email.");
      return;
    }
    setVerifyPending(true);
    try {
      const res = await verifyEmailCodeAction({
        email: parsedEmail.data.email,
        code: verificationCode,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(res.data.redirectTo ?? "/dashboard");
      router.refresh();
    } finally {
      setVerifyPending(false);
    }
  }

  return (
    <div ref={formRef} className="w-full">
      <div className="flex flex-col gap-large-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <p className="font-body text-label-medium uppercase text-text-muted">
            {isSignIn ? "Welcome back" : "Get started"}
          </p>
          <Heading as="h1" size="headline-medium">
            {isSignIn ? "Sign in to K&P" : "Create your account"}
          </Heading>
          <Text variant="body-medium" tone="muted">
            {isSignIn
              ? "Use your email and password to continue."
              : "Order from the Kitchen or the Pantry with one account."}
          </Text>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-base-spacing"
          noValidate
        >
          <TextInput
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            label="Email address"
            placeholder="you@example.com"
            value={email}
            onBlur={() => handleFieldBlur("email")}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            error={emailError ?? undefined}
            valid={emailValid}
            required
            disabled={isPending}
          />

          <div className="flex flex-col gap-extra-small-spacing">
            <div className="flex items-center justify-between gap-small-spacing">
              <label
                htmlFor="auth-password"
                className="font-body text-label-large text-text"
              >
                Password
              </label>
              {isSignIn ? (
                <Link
                  href="/forgot-password"
                  className="inline-flex min-h-[44px] items-center rounded-medium font-body text-label-medium text-secondary underline decoration-outline underline-offset-4 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  Forgot password?
                </Link>
              ) : null}
            </div>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignIn ? "current-password" : "new-password"}
                autoCapitalize="none"
                spellCheck={false}
                value={password}
                onFocus={() => {
                  if (!isSignIn) setShowPasswordRequirements(true);
                }}
                onBlur={() => handleFieldBlur("password")}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (!isSignIn) setShowPasswordRequirements(true);
                  setError(null);
                }}
                required
                disabled={isPending}
                minLength={isSignIn ? undefined : 8}
                maxLength={128}
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={
                  [
                    passwordError ? "auth-password-error" : null,
                    !isSignIn && showPasswordRequirements
                      ? "auth-password-requirements"
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                className={`min-h-[44px] w-full rounded-medium border bg-background px-medium-spacing py-small-spacing pr-[88px] font-body text-body-medium text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:bg-disabled-fill disabled:text-disabled-text ${FIELD_TRANSITION_CLASSES} ${fieldStateClasses(
                  resolveFieldState(Boolean(passwordError), passwordValid),
                )}`}
                placeholder={
                  isSignIn ? "Enter your password" : "At least 8 characters"
                }
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                disabled={isPending}
                aria-pressed={showPassword}
                aria-controls="auth-password"
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-0 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-medium px-small-spacing font-body text-label-medium text-secondary hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:text-disabled-text"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {!isSignIn && showPasswordRequirements ? (
              <PasswordRequirements
                id="auth-password-requirements"
                password={password}
              />
            ) : null}
            {passwordError ? (
              <p
                id="auth-password-error"
                role="alert"
                className="font-body text-body-small text-error"
              >
                {passwordError}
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

          {infoMessage ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-medium border border-success bg-success-container px-medium-spacing py-small-spacing"
            >
              <Text variant="body-small" tone="success">
                {infoMessage}
              </Text>
            </div>
          ) : null}

          {showResend ? (
            <div className="flex flex-col gap-small-spacing rounded-medium border border-outline-variant bg-surface-variant p-medium-spacing">
              <Text variant="body-small" tone="muted">
                Enter the code from your email. You can also resend a new code.
              </Text>
              <div className="flex flex-col gap-small-spacing sm:flex-row sm:items-end">
                <div className="w-full sm:max-w-[220px]">
                  <TextInput
                    id="auth-email-code"
                    name="code"
                    label="Verification code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="8-digit code"
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={verifyPending || verificationCode.trim().length < 6}
                  onClick={handleVerifyCode}
                >
                  {verifyPending ? "Verifying..." : "Verify code"}
                </Button>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={handleResend}
                disabled={resendPending || isPending}
                className="self-start"
              >
                {resendPending ? "Sending code..." : "Resend code"}
              </Button>
              {resendMessage ? (
                <div role="status" aria-live="polite">
                  <Text variant="body-small" tone="success">
                    {resendMessage}
                  </Text>
                </div>
              ) : null}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            disabled={isPending || !isFormValid}
            className="mt-small-spacing w-full"
          >
            {isPending
              ? isSignIn
                ? "Signing in..."
                : "Creating account..."
              : isSignIn
                ? "Sign in"
                : "Create account"}
          </Button>
        </form>

        {showModeSwitch ? (
          <p className="font-body text-body-small text-text-muted">
            {isSignIn ? (
              <>
                Don&apos;t have an account?{" "}
                {onSwitchMode ? (
                  <button
                    type="button"
                    onClick={() => onSwitchMode("sign-up")}
                    className={SWITCH_LINK_CLASSES}
                  >
                    Create one
                  </button>
                ) : (
                  <Link href="/sign-up" className={SWITCH_LINK_CLASSES}>
                    Create one
                  </Link>
                )}
              </>
            ) : (
              <>
                Already have an account?{" "}
                {onSwitchMode ? (
                  <button
                    type="button"
                    onClick={() => onSwitchMode("sign-in")}
                    className={SWITCH_LINK_CLASSES}
                  >
                    Sign in
                  </button>
                ) : (
                  <Link href="/sign-in" className={SWITCH_LINK_CLASSES}>
                    Sign in
                  </Link>
                )}
              </>
            )}
          </p>
        ) : null}

        <p className="border-t border-outline-variant pt-base-spacing font-body text-body-small text-text-muted">
          By continuing, you agree to use K&P for your household orders.
        </p>
      </div>
    </div>
  );
}
