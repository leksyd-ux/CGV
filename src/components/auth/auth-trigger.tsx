"use client";

import type { MouseEvent, ReactNode } from "react";
import type { AuthMode } from "@/features/auth/types";

export const AUTH_OPEN_EVENT = "cgv:auth-open";

type AuthTriggerProps = {
  mode: AuthMode;
  children: ReactNode;
  className?: string;
};

/**
 * Opens the on-page auth dialog without leaving the landing page. Falls back to
 * the standalone auth route when JavaScript is off or the click is modified.
 */
export function AuthTrigger({ mode, children, className }: AuthTriggerProps) {
  const href = mode === "sign-up" ? "/sign-up" : "/sign-in";

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    window.dispatchEvent(
      new CustomEvent(AUTH_OPEN_EVENT, { detail: { mode } }),
    );
  }

  return (
    <a href={href} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}
