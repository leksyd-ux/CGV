import type { ReactNode } from "react";
import Link from "next/link";
import { AUTH_BACK_HOME_CLASSES } from "@/components/auth/auth-styles";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-background text-on-background">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-base-spacing py-large-spacing sm:px-extra-large-spacing">
        <header className="flex items-center justify-between gap-base-spacing border-b border-outline-variant pb-small-spacing">
          <Logo />
          <Link href="/" className={AUTH_BACK_HOME_CLASSES}>
            Back to home
          </Link>
        </header>

        <div className="flex flex-1 items-center justify-center py-very-large-spacing">
          <section className="w-full max-w-md rounded-large border border-outline-variant bg-surface p-base-spacing shadow-level-2 sm:p-very-large-spacing">
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
