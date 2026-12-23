"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import {
  updateAccountMarketingAction,
  updateAccountNameAction,
  updateAccountPhoneAction,
} from "@/features/account/actions";

export function AccountNameForm({
  initialName,
}: {
  initialName: string | null;
}) {
  const [name, setName] = useState(initialName ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setStatus(null);
    try {
      const res = await updateAccountNameAction({ name });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setName(res.data.name);
      setStatus("Name saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-base-spacing">
      <TextInput
        id="account-name"
        name="name"
        autoComplete="name"
        label="Full name"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setError(null);
          setStatus(null);
        }}
        error={error ?? undefined}
        required
        disabled={pending}
      />
      <div className="flex flex-wrap items-center gap-small-spacing">
        <Button type="submit" disabled={pending || name.trim() === ""}>
          {pending ? "Saving..." : "Save name"}
        </Button>
        {status ? (
          <div role="status">
            <Text variant="body-small" tone="success">
              {status}
            </Text>
          </div>
        ) : null}
      </div>
    </form>
  );
}

export function MarketingPreferenceForm({
  initialOptIn,
}: {
  initialOptIn: boolean;
}) {
  const [optIn, setOptIn] = useState(initialOptIn);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function save(next: boolean) {
    if (pending) return;
    const previous = optIn;
    setOptIn(next);
    setPending(true);
    setError(null);
    setStatus(null);
    try {
      const res = await updateAccountMarketingAction({
        marketingOptIn: next,
      });
      if (!res.ok) {
        setOptIn(previous);
        setError(res.error);
        return;
      }
      setOptIn(res.data.marketingOptIn);
      setStatus(
        res.data.marketingOptIn
          ? "Marketing updates turned on."
          : "Marketing updates turned off.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-small-spacing">
      <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-base-spacing">
        <span className="flex flex-col gap-extra-small-spacing">
          <span className="font-body text-label-large text-text">
            Marketing updates
          </span>
          <span className="font-body text-body-small text-text-muted">
            Occasional K&amp;P updates. You can opt out at any time.
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={optIn}
          aria-checked={optIn}
          disabled={pending}
          onChange={(event) => void save(event.target.checked)}
          className="h-6 w-11 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
        />
      </label>
      {error ? (
        <div role="alert">
          <Text variant="body-small" tone="error">
            {error}
          </Text>
        </div>
      ) : null}
      {status ? (
        <div role="status">
          <Text variant="body-small" tone="success">
            {status}
          </Text>
        </div>
      ) : null}
    </div>
  );
}

export function AccountPhoneForm({
  initialPhone,
}: {
  initialPhone: string | null;
}) {
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setStatus(null);
    try {
      const res = await updateAccountPhoneAction({ phone });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPhone(res.data.phone ?? "");
      setStatus(res.data.phone ? "Phone saved." : "Phone removed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-small-spacing">
      <TextInput
        id="account-phone"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        label="Phone number"
        hint="Used as contact information for your account and delivery. No OTP needed."
        placeholder="+2348012345678"
        value={phone}
        onChange={(event) => {
          setPhone(event.target.value);
          setError(null);
          setStatus(null);
        }}
        error={error ?? undefined}
        disabled={pending}
      />
      <div className="flex flex-wrap items-center gap-small-spacing">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving..." : "Save phone"}
        </Button>
        {status ? (
          <div role="status">
            <Text variant="body-small" tone="success">
              {status}
            </Text>
          </div>
        ) : null}
      </div>
    </form>
  );
}
