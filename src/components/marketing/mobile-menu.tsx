"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { buttonClasses } from "@/components/ui/button";
import { MARKETING_CTA, MARKETING_NAV_ITEMS } from "@/config/site";

const MENU_LINK_CLASSES =
  "inline-flex min-h-[52px] items-center border-b border-outline-variant py-small-spacing font-display text-headline-medium text-on-surface transition-colors hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-medium border border-outline-variant bg-surface text-on-surface transition-colors hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background md:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="h-5 w-5"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        id="mobile-menu"
        aria-label="Site menu"
        onClose={() => setOpen(false)}
        className="m-0 h-full max-h-none w-full max-w-none bg-background p-0 text-on-background backdrop:bg-[rgb(31_26_18_/_0.45)]"
      >
        <div className="flex min-h-full flex-col">
          <header className="flex items-center justify-between gap-base-spacing border-b border-outline-variant px-base-spacing py-small-spacing">
            <Logo href={null} />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-medium font-body text-headline-small text-text-muted transition-colors hover:bg-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              &times;
            </button>
          </header>

          <nav
            aria-label="Mobile"
            className="flex flex-1 flex-col px-base-spacing py-small-spacing"
          >
            {MARKETING_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={MENU_LINK_CLASSES}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-col gap-small-spacing border-t border-outline-variant px-base-spacing py-large-spacing">
            <Link
              href="/sign-in"
              onClick={() => setOpen(false)}
              className={`${buttonClasses("secondary")} w-full justify-center`}
            >
              {MARKETING_CTA.secondary.label}
            </Link>
            <Link
              href="/sign-up"
              onClick={() => setOpen(false)}
              className={`${buttonClasses("primary")} w-full justify-center`}
            >
              {MARKETING_CTA.primary.label}
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
