"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { AccountProfile } from "@/features/account/types";
import type { CartSummary } from "@/features/cart/types";
import { formatKoboAsNaira } from "@/lib/money";
import { CartProvider, useCart, type CartNotice } from "./cart-context";
import { CartDrawer } from "./cart-drawer";
import { DashboardModal } from "./dashboard-modal";
import { DashboardNav, type DashboardSectionKey } from "./dashboard-nav";

function CartIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
    >
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.8a1 1 0 0 0 1-.8L21 8H6" />
    </svg>
  );
}

function CartNoticeToast({
  notice,
  onDismiss,
}: {
  notice: CartNotice | null;
  onDismiss: () => void;
}) {
  if (!notice) return null;

  return (
    <div
      role={notice.tone === "error" ? "alert" : "status"}
      className={`fixed bottom-24 left-base-spacing right-base-spacing z-40 flex items-start justify-between gap-base-spacing rounded-medium px-base-spacing py-small-spacing font-body text-body-medium shadow-level-2 sm:left-auto sm:max-w-sm ${
        notice.tone === "error"
          ? "bg-error-container text-on-error-container"
          : "bg-success-container text-success"
      }`}
    >
      <span>{notice.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="-my-small-spacing inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-medium font-body text-title-small text-current"
      >
        ×
      </button>
    </div>
  );
}

function InlineNotice({ notice }: { notice: CartNotice | null }) {
  if (!notice) return null;

  return (
    <div
      role={notice.tone === "error" ? "alert" : "status"}
      className={`rounded-medium px-base-spacing py-small-spacing font-body text-body-medium ${
        notice.tone === "error"
          ? "bg-error-container text-on-error-container"
          : "bg-success-container text-success"
      }`}
    >
      {notice.message}
    </div>
  );
}

function CartBar({ onOpen }: { onOpen: () => void }) {
  const { cart } = useCart();
  const isEmpty = cart.itemCount === 0;
  const label = isEmpty
    ? "Cart is empty"
    : `Cart · ${cart.itemCount} ${cart.itemCount === 1 ? "item" : "items"} · ${formatKoboAsNaira(cart.subtotalKobo)}`;

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        className={`fixed bottom-base-spacing right-base-spacing z-30 inline-flex min-h-[52px] max-w-[calc(100vw-2rem)] items-center gap-small-spacing rounded-medium px-large-spacing font-body text-label-large transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
          isEmpty
            ? "border border-outline-variant bg-surface text-text-muted shadow-level-1 hover:bg-surface-variant"
            : "bg-primary text-on-primary shadow-level-2 hover:bg-primary-container motion-safe:transition-transform motion-safe:hover:-translate-y-0.5"
        }`}
      >
        <CartIcon />
        <span className="truncate">{label}</span>
      </button>
      <p className="sr-only" role="status" aria-live="polite">
        {cart.itemCount === 0
          ? "Cart is empty."
          : `${cart.itemCount} ${cart.itemCount === 1 ? "item" : "items"} in your cart. Subtotal ${formatKoboAsNaira(cart.subtotalKobo)}.`}
      </p>
    </>
  );
}

function ShellFrame({
  profile,
  activeSection,
  children,
}: {
  profile: AccountProfile;
  activeSection?: DashboardSectionKey;
  children: ReactNode;
}) {
  const [cartOpen, setCartOpen] = useState(false);
  const { cart, pending, notice, setQuantity, removeItem, clearNotice } =
    useCart();

  useEffect(() => {
    function openFromHash() {
      if (window.location.hash === "#cart") {
        setCartOpen(true);
      }
    }

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  function closeCart(): void {
    setCartOpen(false);
    clearNotice();
    if (window.location.hash === "#cart") {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav profile={profile} activeSection={activeSection} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-col gap-very-large-spacing px-base-spacing pb-32 pt-large-spacing sm:px-extra-large-spacing"
      >
        {children}
      </main>

      {cartOpen ? null : (
        <CartNoticeToast notice={notice} onDismiss={clearNotice} />
      )}
      <CartBar
        onOpen={() => {
          clearNotice();
          setCartOpen(true);
        }}
      />

      <DashboardModal
        open={cartOpen}
        onClose={closeCart}
        title="Your cart"
        description="Everything you have added from the Kitchen and Pantry."
      >
        <div className="flex flex-col gap-base-spacing">
          <InlineNotice notice={notice} />
          <CartDrawer
            cart={cart}
            pending={pending}
            onSetQuantity={setQuantity}
            onRemove={removeItem}
          />
        </div>
      </DashboardModal>
    </div>
  );
}

type StorefrontShellProps = {
  profile: AccountProfile;
  activeSection?: DashboardSectionKey;
  initialCart: CartSummary;
  children: ReactNode;
};

export function StorefrontShell({
  profile,
  activeSection,
  initialCart,
  children,
}: StorefrontShellProps) {
  return (
    <CartProvider initialCart={initialCart}>
      <ShellFrame profile={profile} activeSection={activeSection}>
        {children}
      </ShellFrame>
    </CartProvider>
  );
}
