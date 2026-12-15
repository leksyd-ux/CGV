"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProfileAvatar } from "@/components/dashboard/profile-avatar";
import type { AccountProfile } from "@/features/account/types";

const TRIGGER_CLASSES =
  "inline-flex h-11 min-w-[44px] items-center gap-small-spacing rounded-medium border border-outline-variant bg-surface px-small-spacing text-text transition-colors hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const PANEL_LINK_CLASSES =
  "flex min-h-[44px] items-center rounded-medium px-base-spacing font-body text-label-large text-text transition-colors hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export const ACCOUNT_LINKS = [
  { label: "Profile", href: "/account" },
  { label: "Orders", href: "/orders" },
  { label: "Cart", href: "/dashboard#cart" },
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
        <span className="hidden font-body text-label-large sm:inline">
          Account
        </span>
      </button>

      {open ? (
        <div
          id="account-panel"
          className="absolute right-0 top-full z-40 mt-small-spacing w-72 overflow-hidden rounded-large border border-outline-variant bg-surface shadow-level-2"
        >
          <div className="flex items-center gap-base-spacing border-b border-outline-variant px-base-spacing py-medium-spacing">
            <ProfileAvatar
              name={profile.name}
              email={profile.email}
              size="small"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-body text-title-small text-text">
                {profile.name ?? "Your profile"}
              </span>
              <span className="truncate font-body text-body-small text-text-muted">
                {profile.email ?? "No email on file"}
              </span>
            </div>
          </div>

          <nav aria-label="Account links" className="p-small-spacing">
            <ul className="flex flex-col">
              {ACCOUNT_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={(event) => {
                      setOpen(false);
                      const hash = item.href.split("#")[1];
                      if (hash && window.location.pathname === "/dashboard") {
                        event.preventDefault();
                        window.location.hash = hash;
                      }
                    }}
                    className={PANEL_LINK_CLASSES}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
