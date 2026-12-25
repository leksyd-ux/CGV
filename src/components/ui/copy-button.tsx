"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type CopyButtonProps = {
  value: string;
  label?: string;
};

export function CopyButton({ value, label = "Copy" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={handleCopy}
      aria-label={`${label} ${value}`}
      className="min-h-[36px] rounded-full px-medium-spacing py-extra-small-spacing text-label-small"
    >
      {copied ? "Copied" : label}
    </Button>
  );
}
