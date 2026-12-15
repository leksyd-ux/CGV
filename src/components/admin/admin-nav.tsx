import type { Role } from "@prisma/client";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions";
import { canManageAdmin, canManageOperations, isOwner } from "@/server/auth/roles";

const LINK_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-medium px-base-spacing py-small-spacing font-body text-label-large text-text hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export function AdminNav({ name, role }: { name: string | null; role: Role }) {
  const links = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/catalog", label: "Catalog" },
  ];

  if (canManageOperations(role)) {
    links.push({ href: "/admin/delivery", label: "Delivery" });
    links.push({ href: "/admin/orders", label: "Orders" });
  }

  if (canManageAdmin(role)) {
    links.push({ href: "/admin/audit", label: "Audit" });
    links.push({ href: "/admin/incidents", label: "Incidents" });
  }

  if (isOwner(role)) {
    links.push({ href: "/admin/staff", label: "Staff" });
  }

  return (
    <header className="w-full border-b border-outline-variant bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-small-spacing px-base-spacing py-small-spacing">
        <div className="flex items-center justify-between gap-small-spacing">
          <Logo href="/admin" />
          <div className="flex items-center gap-medium-spacing">
            <span className="hidden font-body text-body-small text-text-muted sm:inline">
              {name ?? "Staff"}
            </span>
            <form action={signOutAction}>
              <Button type="submit" variant="secondary">
                Sign out
              </Button>
            </form>
          </div>
        </div>

        <nav
          aria-label="Admin sections"
          className="flex flex-wrap items-center gap-small-spacing"
        >
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={LINK_CLASSES}>
              {link.label}
            </Link>
          ))}
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center rounded-medium px-base-spacing py-small-spacing font-body text-label-large text-text-muted hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            Customer view
          </Link>
        </nav>
      </div>
    </header>
  );
}
