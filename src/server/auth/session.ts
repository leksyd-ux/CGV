import { cache } from "react";
import { redirect } from "next/navigation";
import {
  canManageAdmin,
  canManageCatalog,
  canManageOperations,
} from "@/server/auth/roles";
import { createSupabaseServerClient } from "@/server/auth/supabase";
import {
  countUserAddresses,
  findActiveUserBySupabaseUid,
  type UserProfileSummary,
} from "@/server/db/user-repository";
import { logger } from "@/server/logger";

export type CustomerSessionUser = UserProfileSummary & {
  onboardingCompleted: boolean;
  // Derived from Supabase Auth so email verification status is always live.
  emailVerifiedAt: Date | null;
};

/** Determine whether a customer has finished or skipped through initial onboarding. */
export async function resolveOnboardingCompleted(
  profile: UserProfileSummary,
): Promise<boolean> {
  if (profile.onboardingCompletedAt || Boolean(profile.name)) {
    return true;
  }
  const addressCount = await countUserAddresses(profile.id);
  return addressCount > 0;
}

// R30, CS-18, SEC-03, SEC-10: Session and role checks always run on the server.
// Fail closed when Supabase is unconfigured or the session is absent.
// Cached per request so layout + page guards do not duplicate auth/DB round trips.
export const getCurrentUserSession = cache(
  async (): Promise<CustomerSessionUser | null> => {
    const clientResult = await createSupabaseServerClient();
    if (!clientResult.ok) {
      return null;
    }

    try {
      const { data, error } = await clientResult.data.auth.getClaims();
      if (error || !data?.claims?.sub) {
        return null;
      }

      const profile = await findActiveUserBySupabaseUid(data.claims.sub);
      if (!profile) {
        return null;
      }

      const onboardingCompleted = await resolveOnboardingCompleted(profile);
      let emailConfirmedAt: string | null =
        typeof data.claims.email_confirmed_at === "string"
          ? data.claims.email_confirmed_at
          : null;

      // Supabase JWT claims do not include email_confirmed_at; read it live from auth.getUser().
      if (!emailConfirmedAt) {
        const userResult = await clientResult.data.auth.getUser();
        if (!userResult.error && userResult.data.user?.email_confirmed_at) {
          emailConfirmedAt = userResult.data.user.email_confirmed_at;
        }
      }

      const emailVerifiedAt = emailConfirmedAt
        ? new Date(emailConfirmedAt)
        : null;

      return { ...profile, onboardingCompleted, emailVerifiedAt };
    } catch (err) {
      logger.error("auth.session.lookup_failed", {
        reason: err instanceof Error ? err.message : "unknown",
      });
      return null;
    }
  },
);

export async function requireCustomerSession(): Promise<CustomerSessionUser> {
  const user = await getCurrentUserSession();
  if (!user) {
    redirect("/sign-in");
  }
  return user;
}

export async function requireCatalogStaffSession(): Promise<CustomerSessionUser> {
  const user = await getCurrentUserSession();
  if (!user) {
    redirect("/sign-in");
  }
  if (!canManageCatalog(user.role)) {
    redirect("/dashboard");
  }
  return user;
}

export async function requireOperationsSession(): Promise<CustomerSessionUser> {
  const user = await getCurrentUserSession();
  if (!user) {
    redirect("/sign-in");
  }
  if (!canManageOperations(user.role)) {
    redirect("/admin");
  }
  return user;
}

export async function requireAdminSession(): Promise<CustomerSessionUser> {
  const user = await getCurrentUserSession();
  if (!user) {
    redirect("/sign-in");
  }
  if (!canManageAdmin(user.role)) {
    redirect("/admin");
  }
  return user;
}
