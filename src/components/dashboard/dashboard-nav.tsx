// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import Link from "next/link";
import { signOutAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";

export type DashboardSectionKey =
  "kitchen" | "pantry" | "orders" | "addresses" | "account";

export const DASHBOARD_NAV_ITEMS: Array<{
  key: DashboardSectionKey;
  label: string;
  href: string;
}> = [
  { key: "kitchen", label: "Kitchen", href: "/kitchen" },
  { key: "pantry", label: "Pantry", href: "/pantry" },
  { key: "orders", label: "Orders", href: "/orders" },
  { key: "addresses", label: "Addresses", href: "/addresses" },
  { key: "account", label: "Account", href: "/account" },
];

type DashboardNavProps = {
  activeSection?: DashboardSectionKey;
};

export function DashboardNav({ activeSection }: DashboardNavProps) {
  return (
    <header className="w-full border-b border-outline-variant bg-surface">
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-small-spacing px-base-spacing py-small-spacing">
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

        <form action={signOutAction}>
          <Button type="submit" variant="secondary">
            Sign out
          </Button>
        </form>
      </div>
    </header>
  );
}
