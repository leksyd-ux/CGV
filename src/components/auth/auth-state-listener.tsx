"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const FOCUS_REFRESH_MS = 60_000;

/**
 * Refreshes server-rendered session state after auth changes. Focus refresh is
 * throttled to avoid re-running dynamic pages on every tab switch.
 */
export function AuthStateListener() {
  const router = useRouter();

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    let lastRefreshAt = 0;

    let unsubscribe: (() => void) | undefined;

    if (url && anonKey) {
      const supabase = createBrowserClient(url, anonKey);
      const { data } = supabase.auth.onAuthStateChange((event) => {
        if (
          event === "SIGNED_IN" ||
          event === "SIGNED_OUT" ||
          event === "USER_UPDATED" ||
          event === "TOKEN_REFRESHED"
        ) {
          lastRefreshAt = Date.now();
          router.refresh();
        }
      });
      unsubscribe = () => data.subscription.unsubscribe();
    }

    function onFocus() {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastRefreshAt < FOCUS_REFRESH_MS) return;
      lastRefreshAt = now;
      router.refresh();
    }

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    return () => {
      unsubscribe?.();
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [router]);

  return null;
}
