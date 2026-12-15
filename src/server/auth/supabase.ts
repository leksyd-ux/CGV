import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import type { Result } from "@/lib/result";
import { logger } from "@/server/logger";

type PendingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

function buildCookieOptions(options: CookieOptions): CookieOptions {
  return {
    ...options,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  };
}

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
            cookieStore.set(name, value, buildCookieOptions(options));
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

/** Build a Supabase client for Route Handlers and flush session cookies onto redirect responses. */
export function createSupabaseRouteHandlerClient(request: NextRequest): Result<{
  client: ReturnType<typeof createServerClient>;
  applyCookies: (response: NextResponse) => NextResponse;
}> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      ok: false,
      error: "Authentication service is not configured yet.",
    };
  }

  const pendingCookies: PendingCookie[] = [];

  const client = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const cookie of cookiesToSet) {
          pendingCookies.push(cookie);
        }
      },
    },
  });

  return {
    ok: true,
    data: {
      client,
      applyCookies(response: NextResponse): NextResponse {
        for (const { name, value, options } of pendingCookies) {
          response.cookies.set(name, value, buildCookieOptions(options));
        }
        return response;
      },
    },
  };
}
