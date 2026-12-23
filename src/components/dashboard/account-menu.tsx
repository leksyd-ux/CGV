"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProfileAvatar } from "@/components/dashboard/profile-avatar";
import { Button } from "@/components/ui/button";
import type { AccountProfile } from "@/features/account/types";
import { signOutAction } from "@/features/auth/actions";

const TRIGGER_CLASSES =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-background text-text transition-colors hover:border-outline hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

const PANEL_LINK_CLASSES =
  "flex min-h-[36px] items-center rounded-medium px-small-spacing py-extra-small-spacing font-body text-body-small text-text transition-colors hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

export const ACCOUNT_LINKS = [
  { label: "Profile", href: "/account" },
  { label: "Orders", href: "/orders" },
  { label: "Addresses", href: "/addresses" },
] as const;

type AccountMenuProps = {
  profile: AccountProfile;
};

export function AccountMenu({ profile }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="account-panel"
        aria-label="Open account menu"
        className={TRIGGER_CLASSES}
      >
        <ProfileAvatar name={profile.name} email={profile.email} size="small" />
      </button>

      {open ? (
        <div
          id="account-panel"
          role="dialog"
          aria-label="Account navigation drawer"
          className="absolute right-0 top-full z-40 mt-small-spacing w-64 rounded-large border border-outline-variant bg-surface p-base-spacing shadow-level-2"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-small-spacing">
            <div className="flex min-w-0 items-center gap-small-spacing">
              <ProfileAvatar
                name={profile.name}
                email={profile.email}
                size="small"
              />
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-body text-label-large text-text">
                  {profile.name ?? "Your profile"}
                </span>
                <span className="truncate font-body text-label-small text-text-muted">
                  {profile.email ?? "No email on file"}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close account menu"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-surface-variant hover:text-text"
            >
              ✕
            </button>
          </div>

          <nav aria-label="Account links" className="mt-small-spacing">
            <ul className="flex flex-col gap-extra-small-spacing">
              {ACCOUNT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={PANEL_LINK_CLASSES}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <form
            action={signOutAction}
            className="mt-small-spacing border-t border-outline-variant pt-small-spacing"
          >
            <Button
              type="submit"
              variant="secondary"
              className="w-full rounded-full"
            >
              Sign out
            </Button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
