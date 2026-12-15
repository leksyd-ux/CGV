import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireCatalogStaffSession } from "@/server/auth/session";

export const metadata = { title: "Admin" };

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  // R30: every admin screen is guarded on the server, not in the UI.
  const user = await requireCatalogStaffSession();

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-base-spacing focus:top-base-spacing focus:z-50 focus:rounded-medium focus:bg-surface focus:px-base-spacing focus:py-small-spacing focus:font-body focus:text-label-large focus:text-on-surface focus:shadow-level-2 focus:outline-none focus:ring-2 focus:ring-focus"
      >
        Skip to content
      </a>
      <AdminNav name={user.name} role={user.role} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-col gap-large-spacing px-base-spacing py-large-spacing"
      >
        {children}
      </main>
    </div>
  );
}
