import type { ReactNode } from "react";
import { AuthStateListener } from "@/components/auth/auth-state-listener";
import { requireCustomerSession } from "@/server/auth/session";

export default async function CustomerLayout({
  children,
}: {
  children: ReactNode;
}) {
  // R30, SEC-03: Guard every customer screen at the layout so a new page
  // cannot forget the session check.
  await requireCustomerSession();

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-base-spacing focus:top-base-spacing focus:z-50 focus:rounded-medium focus:bg-surface focus:px-base-spacing focus:py-small-spacing focus:font-body focus:text-label-large focus:text-on-surface focus:shadow-level-2 focus:outline-none focus:ring-2 focus:ring-focus"
      >
        Skip to content
      </a>
      <AuthStateListener />
      {children}
    </>
  );
}
