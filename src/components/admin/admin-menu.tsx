"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";

export type AdminNavLink = {
  href: string;
  label: string;
};

export function AdminMenu({
  name,
  roleLabel,
  links,
}: {
  name: string | null;
  roleLabel: string;
  links: AdminNavLink[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Open staff menu"
        className="inline-flex min-h-[40px] items-center gap-small-spacing rounded-full border border-outline-variant bg-background px-base-spacing py-extra-small-spacing font-body text-label-large text-text transition-colors hover:border-outline hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-container font-body text-label-small text-on-primary-container">
          {(name ?? "S").slice(0, 1).toUpperCase()}
        </span>
        <span className="max-w-[120px] truncate">{name ?? "Staff"}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Staff navigation drawer"
          className="absolute right-0 top-full z-40 mt-small-spacing w-64 rounded-large border border-outline-variant bg-surface p-base-spacing shadow-level-2"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-small-spacing">
            <div className="min-w-0">
              <p className="truncate font-body text-label-large text-text">
                {name ?? "Staff"}
              </p>
              <p className="font-body text-label-small text-text-muted">
                {roleLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close staff menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-text-muted hover:bg-surface-variant hover:text-text"
            >
              ✕
            </button>
          </div>

          <nav
            aria-label="Admin drawer links"
            className="mt-small-spacing flex flex-col gap-extra-small-spacing"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[36px] items-center rounded-medium px-small-spacing py-extra-small-spacing font-body text-body-small text-text transition-colors hover:bg-surface-variant"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="flex min-h-[36px] items-center rounded-medium px-small-spacing py-extra-small-spacing font-body text-body-small text-text-muted transition-colors hover:bg-surface-variant hover:text-text"
            >
              Customer view
            </Link>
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
