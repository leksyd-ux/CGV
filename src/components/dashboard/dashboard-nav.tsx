"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AccountMenu } from "@/components/dashboard/account-menu";
import { Logo } from "@/components/brand/logo";
import { BowlIcon, PantryIcon } from "@/components/ui/icons";
import type { AccountProfile } from "@/features/account/types";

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
  cartAction?: ReactNode;
};

function NavLink({
  item,
  isActive,
}: {
  item: (typeof DASHBOARD_NAV_ITEMS)[number];
  isActive: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-small-spacing rounded-full px-large-spacing py-small-spacing font-body text-label-large transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
        isActive
          ? "bg-primary text-on-primary shadow-level-1"
          : "border border-outline-variant bg-background text-text hover:border-outline hover:bg-surface-variant"
      }`}
    >
      {item.key === "kitchen" ? (
        <BowlIcon className="h-4 w-4 shrink-0" />
      ) : (
        <PantryIcon className="h-4 w-4 shrink-0" />
      )}
      <span>{item.label}</span>
    </Link>
  );
}

export function DashboardNav({
  activeSection,
  profile,
  cartAction,
}: DashboardNavProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-outline-variant bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-small-spacing px-base-spacing py-small-spacing sm:px-extra-large-spacing">
        <div className="flex items-center justify-between gap-small-spacing md:grid md:grid-cols-[1fr_auto_1fr]">
          <div className="justify-self-start">
            <Logo href="/dashboard" size="compact" />
          </div>

          <nav
            aria-label="Customer sections"
            className="hidden items-center justify-center gap-small-spacing justify-self-center md:flex"
          >
            {DASHBOARD_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.key}
                item={item}
                isActive={activeSection === item.key}
              />
            ))}
          </nav>

          <div className="flex items-center justify-self-end gap-small-spacing">
            {cartAction}
            {profile ? <AccountMenu profile={profile} /> : null}
          </div>
        </div>

        <nav
          aria-label="Customer sections"
          className="flex items-center justify-center gap-small-spacing md:hidden"
        >
          {DASHBOARD_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.key}
              item={item}
              isActive={activeSection === item.key}
            />
          ))}
        </nav>
      </div>
    </header>
  );
}
