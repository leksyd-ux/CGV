import { getPublicEnv, getServerEnv } from "@/config/env";
import type { Result } from "@/lib/result";
import { logger } from "@/server/logger";
import { createClient } from "@supabase/supabase-js";

function createAdminClient() {
  const { NEXT_PUBLIC_SUPABASE_URL } = getPublicEnv();
  const { SUPABASE_SERVICE_ROLE_KEY } = getServerEnv();

  if (!NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  return createClient(
    NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

/** Expose a server-only Supabase admin client for private storage uploads (UPL-02). */
export function createSupabaseAdminClient(): Result<
  NonNullable<ReturnType<typeof createAdminClient>>
> {
  const client = createAdminClient();
  if (!client) {
    return {
      ok: false,
      error: "Supabase admin client is not configured yet.",
    };
  }
  return { ok: true, data: client };
}

/** R32: account deletion is handled by Supabase Auth, never a custom password store. */
export async function deleteSupabaseAuthUser(
  supabaseUid: string,
): Promise<Result<{ deleted: true }>> {
  const client = createAdminClient();
  if (!client) {
    return { ok: false, error: "Account deletion is not configured yet." };
  }

  const { error } = await client.auth.admin.deleteUser(supabaseUid);
  if (error) {
    return { ok: false, error: "Could not delete the sign-in account." };
  }

  return { ok: true, data: { deleted: true } };
}

export async function listSupabaseAuthUserIds(): Promise<
  Result<{ ids: Set<string> }>
> {
  const client = createAdminClient();
  if (!client) {
    return { ok: false, error: "Account reconciliation is not configured yet." };
  }

  const ids = new Set<string>();
  const perPage = 1000;

  try {
    for (let page = 1; ; page += 1) {
      const { data, error } = await client.auth.admin.listUsers({
        page,
        perPage,
      });
      if (error) {
        logger.error("supabase.admin.list_users_failed", {
          reason: error.message,
        });
        return { ok: false, error: "Could not list Supabase Auth users." };
      }
      for (const user of data.users) {
        ids.add(user.id);
      }
      if (data.users.length < perPage) {
        return { ok: true, data: { ids } };
      }
    }
  } catch (error) {
    logger.error("supabase.admin.list_users_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, error: "Could not list Supabase Auth users." };
  }
}
