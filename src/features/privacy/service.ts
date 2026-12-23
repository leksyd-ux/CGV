import type { Result } from "@/lib/result";
import { deleteSupabaseAuthUser } from "@/server/auth/supabase-admin";
import { eraseUserData, type ErasedUserData } from "@/server/db/privacy-repository";

export type DeleteAccountResult = { deleted: true; data: ErasedUserData };

export type DeleteAccountDependencies = {
  deleteAuthUser: (supabaseUid: string) => Promise<Result<{ deleted: true }>>;
  eraseData: (userId: string) => Promise<Result<ErasedUserData>>;
};

const defaultDependencies: DeleteAccountDependencies = {
  deleteAuthUser: deleteSupabaseAuthUser,
  eraseData: eraseUserData,
};

export async function deleteAccount(
  input: { userId: string; supabaseUid: string },
  dependencies: DeleteAccountDependencies = defaultDependencies,
): Promise<Result<DeleteAccountResult>> {
  const authResult = await dependencies.deleteAuthUser(input.supabaseUid);
  if (!authResult.ok) {
    return authResult;
  }

  const eraseResult = await dependencies.eraseData(input.userId);
  if (!eraseResult.ok) {
    return eraseResult;
  }

  return { ok: true, data: { deleted: true, data: eraseResult.data } };
}
