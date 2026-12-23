"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CartIcon } from "@/components/ui/icons";
import type { AccountProfile } from "@/features/account/types";
import type { CartSummary } from "@/features/cart/types";
import { formatKoboAsNaira } from "@/lib/money";
import { CartProvider, useCart, type CartNotice } from "./cart-context";
import { CartDrawer } from "./cart-drawer";
import { DashboardModal } from "./dashboard-modal";
import { DashboardNav, type DashboardSectionKey } from "./dashboard-nav";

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

function CartHeaderButton({
  count,
  onOpen,
}: {
  count: number;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={
        count > 0
          ? `Open cart, ${count} ${count === 1 ? "item" : "items"}`
          : "Open cart"
      }
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant bg-surface text-text transition-colors hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <CartIcon />
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 py-0.5 font-body text-[10px] font-bold leading-none text-on-primary shadow-[0_0_10px_rgba(234,179,8,0.85)] ring-2 ring-surface">
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </button>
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
        className={`fixed bottom-base-spacing right-base-spacing z-30 inline-flex min-h-[52px] max-w-[calc(100vw-2rem)] items-center gap-small-spacing rounded-full px-extra-large-spacing font-body text-label-large transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
          isEmpty
            ? "border border-outline-variant bg-surface text-text-muted shadow-level-1 hover:border-outline hover:bg-surface-variant"
            : "bg-primary text-on-primary shadow-level-2 hover:bg-primary-container motion-safe:transition-transform motion-safe:hover:-translate-y-0.5"
        }`}
      >
        <CartIcon className="h-5 w-5 shrink-0" />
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
  showCart = true,
  children,
}: {
  profile: AccountProfile;
  activeSection?: DashboardSectionKey;
  showCart?: boolean;
  children: ReactNode;
}) {
  const [cartOpen, setCartOpen] = useState(false);
  const {
    cart,
    pending,
    notice,
    setQuantity,
    removeItem,
    clearCart,
    clearNotice,
  } = useCart();

  useEffect(() => {
    if (!showCart) return;
    function openFromHash() {
      if (window.location.hash === "#cart") {
        setCartOpen(true);
      }
    }

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [showCart]);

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
      <DashboardNav
        profile={profile}
        activeSection={activeSection}
        cartAction={
          <CartHeaderButton
            count={cart.itemCount}
            onOpen={() => {
              clearNotice();
              setCartOpen(true);
            }}
          />
        }
      />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-col gap-very-large-spacing px-base-spacing pb-32 pt-large-spacing sm:px-extra-large-spacing"
      >
        {children}
      </main>

      {cartOpen ? null : (
        <CartNoticeToast notice={notice} onDismiss={clearNotice} />
      )}
      {showCart ? (
        <CartBar
          onOpen={() => {
            clearNotice();
            setCartOpen(true);
          }}
        />
      ) : null}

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
            onClear={clearCart}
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
  showCart?: boolean;
  children: ReactNode;
};

export function StorefrontShell({
  profile,
  activeSection,
  initialCart,
  showCart = true,
  children,
}: StorefrontShellProps) {
  return (
    <CartProvider initialCart={initialCart}>
      <ShellFrame
        profile={profile}
        activeSection={activeSection}
        showCart={showCart}
      >
        {children}
      </ShellFrame>
    </CartProvider>
  );
}
