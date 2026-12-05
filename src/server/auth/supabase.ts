import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Result } from "@/lib/result";
import { logger } from "@/server/logger";

export async function createSupabaseServerClient(): Promise<
  Result<ReturnType<typeof createServerClient>>
> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      ok: false,
      error: "Authentication service is not configured yet.",
    };
  }

  const cookieStore = await cookies();

  const client = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, {
              ...options,
              httpOnly: true,
              secure: process.env.NODE_ENV === "production",
              sameSite: "lax",
            });
          }
        } catch (err) {
          // Server components cannot mutate cookies during render; middleware/actions handle writes.
          logger.warn("supabase.cookie.write_skipped", {
            reason: err instanceof Error ? err.message : "unknown",
          });
        }
      },
    },
  });

  return { ok: true, data: client };
}
