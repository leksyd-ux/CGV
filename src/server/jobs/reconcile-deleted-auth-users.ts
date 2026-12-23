import type { Result } from "@/lib/result";
import { listSupabaseAuthUserIds } from "@/server/auth/supabase-admin";
import {
  eraseUserData,
  listUsersMissingFromAuth,
  type ErasedUserData,
  type StaleAuthUser,
} from "@/server/db/privacy-repository";
import { logger } from "@/server/logger";

export type ReconcileDeletedAuthUsersDependencies = {
  listAuthUserIds: () => Promise<Result<{ ids: Set<string> }>>;
  listStaleUsers: (
    authUserIds: ReadonlySet<string>,
    limit: number,
  ) => Promise<StaleAuthUser[]>;
  eraseData: (userId: string) => Promise<Result<ErasedUserData>>;
};

const defaultDependencies: ReconcileDeletedAuthUsersDependencies = {
  listAuthUserIds: listSupabaseAuthUserIds,
  listStaleUsers: listUsersMissingFromAuth,
  eraseData: eraseUserData,
};

/** FR-049: erase local records when an account was deleted in Supabase Auth. */
export async function reconcileDeletedAuthUsers({
  limit = 100,
  dependencies = defaultDependencies,
}: {
  limit?: number;
  dependencies?: ReconcileDeletedAuthUsersDependencies;
} = {}): Promise<number> {
  const auth = await dependencies.listAuthUserIds();
  if (!auth.ok) {
    logger.error("privacy.reconcile_auth_failed", { reason: auth.error });
    return 0;
  }

  const staleUsers = await dependencies.listStaleUsers(
    auth.data.ids,
    limit,
  );
  let erased = 0;

  for (const user of staleUsers) {
    const result = await dependencies.eraseData(user.id);
    if (result.ok) {
      erased += 1;
      continue;
    }
    logger.error("privacy.reconcile_erase_failed", { reason: result.error });
  }

  return erased;
}
