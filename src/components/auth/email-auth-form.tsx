"use client";

// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { TextInput } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import {
  signInWithEmailAction,
  signUpWithEmailAction,
} from "@/features/auth/actions";

type AuthMode = "sign-in" | "sign-up";

export function EmailAuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setInfoMessage(null);
    setIsPending(true);

    try {
      if (mode === "sign-in") {
        const res = await signInWithEmailAction({ email, password });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        router.push(res.data.redirectTo);
        router.refresh();
        return;
      }

      const res = await signUpWithEmailAction({ email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }

      if (res.data.needsEmailConfirmation) {
        setInfoMessage(
          "Account created. Check your email to confirm, then sign in.",
        );
        setMode("sign-in");
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card className="max-w-md">
      <div className="flex flex-col gap-base-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <Heading as="h1" size="headline-medium">
            {mode === "sign-in" ? "Sign in" : "Create account"}
          </Heading>
          <Text variant="body-medium" tone="muted">
            Use your email and password. You will only verify a Nigerian phone
            number when completing a purchase.
          </Text>
        </div>

        <div
          className="flex gap-small-spacing"
          role="tablist"
          aria-label="Authentication mode"
        >
          <Button
            type="button"
            variant={mode === "sign-in" ? "primary" : "secondary"}
            onClick={() => {
              setMode("sign-in");
              setError(null);
              setInfoMessage(null);
            }}
            className="flex-1"
            role="tab"
            aria-selected={mode === "sign-in"}
          >
            Sign in
          </Button>
          <Button
            type="button"
            variant={mode === "sign-up" ? "primary" : "secondary"}
            onClick={() => {
              setMode("sign-up");
              setError(null);
              setInfoMessage(null);
            }}
            className="flex-1"
            role="tab"
            aria-selected={mode === "sign-up"}
          >
            Create account
          </Button>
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
            label="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <TextInput
            id="auth-password"
            name="password"
            type="password"
            autoComplete={
              mode === "sign-in" ? "current-password" : "new-password"
            }
            label="Password"
            hint="Use at least 8 characters."
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error ? (
            <div
              role="alert"
              className="rounded-small border border-error bg-error-container px-medium-spacing py-small-spacing"
            >
              <Text variant="body-small" className="text-on-error-container">
                {error}
              </Text>
            </div>
          ) : null}

          {infoMessage ? (
            <div
              role="status"
              className="rounded-small border border-success bg-success-container px-medium-spacing py-small-spacing"
            >
              <Text variant="body-small" tone="success">
                {infoMessage}
              </Text>
            </div>
          ) : null}

          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending
              ? mode === "sign-in"
                ? "Signing in..."
                : "Creating account..."
              : mode === "sign-in"
                ? "Sign in"
                : "Create account"}
          </Button>
        </form>
      </div>
    </Card>
  );
}
