"use client";

import { useEffect, useState } from "react";
import { evaluatePasswordRequirements } from "@/lib/password-policy";

const CELEBRATION_MS = 2000;

type PasswordRequirementsProps = {
  id: string;
  password: string;
};

type RequirementItemProps = {
  label: string;
  met: boolean;
};

function MetRequirement({ label }: { label: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHidden(true), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, []);

  if (hidden) return null;

  return (
    <li className="flex items-start gap-small-spacing text-success">
      <span aria-hidden="true">✓</span>
      <span>
        <span className="sr-only">Met: </span>
        {label}
      </span>
    </li>
  );
}

function UnmetRequirement({ label }: { label: string }) {
  return (
    <li className="flex items-start gap-small-spacing text-text-muted">
      <span aria-hidden="true">•</span>
      <span>{label}</span>
    </li>
  );
}

function RequirementItem({ label, met }: RequirementItemProps) {
  if (!met) return <UnmetRequirement label={label} />;
  return <MetRequirement label={label} />;
}

export function PasswordRequirements({
  id,
  password,
}: PasswordRequirementsProps) {
  return (
    <ul
      id={id}
      aria-live="polite"
      className="flex flex-col gap-extra-small-spacing font-body text-body-small"
    >
      {evaluatePasswordRequirements(password).map((requirement) => (
        <RequirementItem
          key={`${requirement.key}-${requirement.met ? "met" : "unmet"}`}
          label={requirement.label}
          met={requirement.met}
        />
      ))}
    </ul>
  );
}
