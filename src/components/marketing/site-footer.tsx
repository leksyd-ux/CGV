import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { MARKETING_NAV_ITEMS, SITE_NAME } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-outline-variant bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-extra-large-spacing px-base-spacing py-very-large-spacing sm:px-extra-large-spacing md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-sm">
          <Logo href="/" />
          <p className="mt-base-spacing font-body text-body-medium text-text-muted">
            Homemade cooked meals alongside curated pantry goods for Lagos
            households.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-very-large-spacing">
          <div>
            <p className="font-body text-label-small uppercase text-text-muted">
              Explore
            </p>
            <ul className="mt-small-spacing flex flex-col">
              {MARKETING_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-[44px] items-center font-body text-body-medium text-on-surface hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="font-body text-label-small uppercase text-text-muted">
              Admin
            </p>
            <ul className="mt-small-spacing flex flex-col">
              <li>
                <Link
                  href="/admin-login"
                  aria-label="Admin sign in"
                  className="inline-flex min-h-[44px] items-center font-body text-body-small text-text-muted transition-colors hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  Admin
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-outline-variant">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-small-spacing px-base-spacing py-base-spacing sm:flex-row sm:items-center sm:justify-between sm:px-extra-large-spacing">
          <p className="font-body text-body-small text-text-muted">
            &copy; 2026 {SITE_NAME}. All rights reserved.
          </p>
          <p className="font-body text-body-small text-text-muted">
            Homemade meals &amp; pantry goods for Lagos households.
          </p>
        </div>
      </div>
    </footer>
  );
}
