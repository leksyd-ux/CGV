import type { Role } from "@prisma/client";
import Link from "next/link";
import { AdminMenu } from "@/components/admin/admin-menu";
import { Logo } from "@/components/brand/logo";
import {
  canManageAdmin,
  canManageOperations,
  isOwner,
} from "@/server/auth/roles";

const LINK_CLASSES =
  "inline-flex min-h-[44px] items-center rounded-full border border-outline-variant bg-background px-base-spacing py-small-spacing font-body text-label-large text-text transition-colors hover:border-outline hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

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
    links.push({ href: "/admin/complaints", label: "Complaints" });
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
          <Logo href="/admin" size="compact" />
          <AdminMenu
            name={name}
            roleLabel={role.replaceAll("_", " ")}
            links={links}
          />
        </div>

        <nav
          aria-label="Admin sections"
          className="hidden flex-wrap items-center gap-small-spacing md:flex"
        >
          <Link href="/admin" className={LINK_CLASSES}>
            Overview
          </Link>
          {canManageAdmin(role) ? (
            <>
              <Link href="/admin/complaints" className={LINK_CLASSES}>
                Complaints
              </Link>
              <Link href="/admin/incidents" className={LINK_CLASSES}>
                Incidents
              </Link>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
