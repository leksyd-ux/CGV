"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { AUTH_BACK_HOME_CLASSES } from "@/components/auth/auth-styles";
import { AUTH_OPEN_EVENT } from "@/components/auth/auth-trigger";
import { Logo } from "@/components/brand/logo";
import type { AuthMode } from "@/features/auth/types";

const EmailAuthForm = dynamic(
  () =>
    import("@/components/auth/email-auth-form").then(
      (mod) => mod.EmailAuthForm,
    ),
  {
    // Only fetch the auth form bundle when the dialog is opened.
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col gap-base-spacing"
      >
        <span className="sr-only">Loading sign-in form</span>
        <div className="h-8 w-2/3 animate-pulse rounded-medium bg-surface-variant" />
        <div className="h-12 w-full animate-pulse rounded-medium bg-surface-variant" />
        <div className="h-12 w-full animate-pulse rounded-medium bg-surface-variant" />
        <div className="h-12 w-full animate-pulse rounded-medium bg-surface-variant" />
      </div>
    ),
  },
);

const CLOSE_BUTTON_CLASSES =
  "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-medium font-body text-title-medium text-text-muted transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export function AuthDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<AuthMode | null>(null);

  useEffect(() => {
    function handleOpen(event: Event) {
      const detail = (event as CustomEvent<{ mode?: AuthMode }>).detail;
      setMode(detail?.mode === "sign-up" ? "sign-up" : "sign-in");
    }

    window.addEventListener(AUTH_OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(AUTH_OPEN_EVENT, handleOpen);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (mode && !dialog.open) {
      dialog.showModal();
    } else if (!mode && dialog.open) {
      dialog.close();
    }
  }, [mode]);

  useEffect(() => {
    if (!mode) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mode]);

  const close = () => setMode(null);

  return (
    <>
      {mode ? (
        // Chrome does not render backdrop-filter on ::backdrop, so this normal
        // fixed layer carries the blur; it sits behind the top-layer dialog.
        <div
          aria-hidden="true"
          className="auth-dialog-backdrop pointer-events-none fixed inset-0 z-40 bg-background/85 backdrop-blur-md"
        />
      ) : null}

      <dialog
        ref={dialogRef}
        onClose={close}
        aria-label={mode === "sign-up" ? "Create account" : "Sign in"}
        className="auth-dialog fixed inset-0 z-50 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0"
      >
        <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-base-spacing py-large-spacing sm:px-extra-large-spacing">
          <header className="flex items-center justify-between gap-base-spacing border-b border-outline-variant pb-small-spacing">
            <Logo href={null} />
            <button
              type="button"
              onClick={close}
              className={AUTH_BACK_HOME_CLASSES}
            >
              Back to home
            </button>
          </header>

          <div
            className="flex flex-1 items-center justify-center py-very-large-spacing"
            onClick={(event) => {
              if (event.target === event.currentTarget) close();
            }}
          >
            <div className="w-full max-w-md rounded-large border border-outline-variant bg-surface p-base-spacing shadow-level-2 sm:p-large-spacing">
              <div className="mb-small-spacing flex justify-end">
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className={CLOSE_BUTTON_CLASSES}
                >
                  <span aria-hidden="true">&times;</span>
                </button>
              </div>

              {mode ? (
                <EmailAuthForm key={mode} mode={mode} onSwitchMode={setMode} />
              ) : null}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
