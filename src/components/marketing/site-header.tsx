import Link from "next/link";
import { AuthTrigger } from "@/components/auth/auth-trigger";
import { Logo } from "@/components/brand/logo";
import { MobileMenu } from "@/components/marketing/mobile-menu";
import { ScrollProgressBar } from "@/components/marketing/scroll-progress-bar";
import { buttonClasses } from "@/components/ui/button";
import { MARKETING_CTA, MARKETING_NAV_ITEMS } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-base-spacing px-base-spacing py-small-spacing sm:px-extra-large-spacing md:grid md:grid-cols-[1fr_auto_1fr]">
        <div className="shrink-0 justify-self-start">
          <Logo href="/" />
        </div>

        <nav
          aria-label="Primary"
          className="hidden items-center justify-center gap-small-spacing justify-self-center md:flex"
        >
          {MARKETING_NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-medium px-small-spacing font-body text-label-large text-text-muted transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-small-spacing justify-self-end">
          <AuthTrigger
            mode="sign-in"
            className="hidden min-h-[44px] items-center rounded-medium px-small-spacing font-body text-label-large text-text-muted transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background md:inline-flex"
          >
            {MARKETING_CTA.secondary.label}
          </AuthTrigger>
          <AuthTrigger
            mode="sign-up"
            className={`${buttonClasses("primary")} max-sm:hidden`}
          >
            {MARKETING_CTA.primary.label}
          </AuthTrigger>
          <MobileMenu />
        </div>
      </div>



      <ScrollProgressBar />
    </header>
  );
}
