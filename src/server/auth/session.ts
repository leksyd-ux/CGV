import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/server/auth/supabase";
import {
  findActiveUserBySupabaseUid,
  type UserProfileSummary,
} from "@/server/db/user-repository";
import { logger } from "@/server/logger";

// R30, CS-18, SEC-03, SEC-10: Session and role checks always run on the server.
// Fail closed when Supabase is unconfigured or the session is absent.
export async function getCurrentUserSession(): Promise<UserProfileSummary | null> {
  const clientResult = await createSupabaseServerClient();
  if (!clientResult.ok) {
    return null;
  }

  try {
    const { data, error } = await clientResult.data.auth.getUser();
    if (error || !data.user) {
      return null;
    }

    return await findActiveUserBySupabaseUid(data.user.id);
  } catch (err) {
    logger.error("auth.session.lookup_failed", {
      reason: err instanceof Error ? err.message : "unknown",
    });
    return null;
  }
}

export async function requireCustomerSession(): Promise<UserProfileSummary> {
  const user = await getCurrentUserSession();
  if (!user) {
    redirect("/sign-in");
  }
  return user;
}
