"use client";

import Link from "next/link";
import { AccountMenu } from "@/components/dashboard/account-menu";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import type { AccountProfile } from "@/features/account/types";
import { signOutAction } from "@/features/auth/actions";

export type DashboardSectionKey =
  "kitchen" | "pantry" | "orders" | "addresses" | "account";

export const DASHBOARD_NAV_ITEMS: Array<{
  key: DashboardSectionKey;
  label: string;
  href: string;
}> = [
  { key: "kitchen", label: "Kitchen", href: "/kitchen" },
  { key: "pantry", label: "Pantry", href: "/pantry" },
];

type DashboardNavProps = {
  activeSection?: DashboardSectionKey;
  profile?: AccountProfile;
};

export function DashboardNav({ activeSection, profile }: DashboardNavProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-outline-variant bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-small-spacing px-base-spacing py-small-spacing sm:px-extra-large-spacing">
        <div className="flex items-center justify-between gap-small-spacing">
          <Logo href="/dashboard" />

          <div className="flex items-center gap-small-spacing">
            {profile ? <AccountMenu profile={profile} /> : null}
            <form action={signOutAction}>
              <Button type="submit" variant="secondary">
                Sign out
              </Button>
            </form>
          </div>
        </div>

        <nav
          aria-label="Customer sections"
          className="flex flex-wrap items-center gap-small-spacing"
        >
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-medium px-base-spacing py-small-spacing font-body text-label-large transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                  isActive
                    ? "bg-primary text-on-primary shadow-level-1"
                    : "bg-surface-variant text-text hover:bg-secondary-container"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
