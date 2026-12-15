import type { Result } from "@/lib/result";
import type {
  UpsertEmailUserResult,
  UserProfileSummary,
} from "@/server/db/user-repository";
import {
  checkAuthFailureLock,
  clearAuthFailures,
  consumeLoginIpQuota,
  consumeOtpSendQuota,
  consumeSignupIpQuota,
  recordAuthFailure,
} from "@/server/rate-limit/service";

export type AuthProviderGateway = {
  signUpWithEmail: (input: { email: string; password: string }) => Promise<
    Result<{
      supabaseUid: string;
      email: string;
      needsEmailConfirmation: boolean;
    }>
  >;
  signInWithEmail: (input: { email: string; password: string }) => Promise<
    Result<{
      supabaseUid: string;
      email: string;
    }>
  >;
  signOut: () => Promise<Result<{ signedOut: true }>>;
  sendPhoneOtp: (phone: string) => Promise<Result<{ sent: true }>>;
  verifyPhoneOtp: (
    phone: string,
    code: string,
  ) => Promise<Result<{ verifiedAt: Date }>>;
};

export type AuthUserStore = {
  upsertEmailUser: (input: {
    supabaseUid: string;
    email: string;
  }) => Promise<UpsertEmailUserResult>;
  updateVerifiedPhone: (
    userId: string,
    phone: string,
    verifiedAt: Date,
  ) => Promise<UserProfileSummary>;
};

const IDENTITY_CONFLICT_MESSAGE =
  "This email is already linked to another account. Please sign in or contact support.";

export async function signUpWithEmailPassword(
  input: { email: string; password: string; ip: string },
  deps: { auth: AuthProviderGateway; users: AuthUserStore },
): Promise<
  Result<{ user: UserProfileSummary; needsEmailConfirmation: boolean }>
> {
  const signupQuota = await consumeSignupIpQuota(input.ip);
  if (!signupQuota.ok) {
    return signupQuota;
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const authRes = await deps.auth.signUpWithEmail({
    email: normalizedEmail,
    password: input.password,
  });

  if (!authRes.ok) {
    return authRes;
  }

  const userRes = await deps.users.upsertEmailUser({
    supabaseUid: authRes.data.supabaseUid,
    email: authRes.data.email,
  });
  if (!userRes.ok) {
    return { ok: false, error: IDENTITY_CONFLICT_MESSAGE };
  }

  return {
    ok: true,
    data: {
      user: userRes.data,
      needsEmailConfirmation: authRes.data.needsEmailConfirmation,
    },
  };
}

export async function signInWithEmailPassword(
  input: { email: string; password: string; ip: string },
  deps: { auth: AuthProviderGateway; users: AuthUserStore },
): Promise<Result<{ user: UserProfileSummary }>> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const [ipQuota, lockCheck] = await Promise.all([
    consumeLoginIpQuota(input.ip),
    checkAuthFailureLock("login", normalizedEmail),
  ]);
  if (!ipQuota.ok) {
    return ipQuota;
  }
  if (!lockCheck.ok) {
    return lockCheck;
  }

  const authRes = await deps.auth.signInWithEmail({
    email: normalizedEmail,
    password: input.password,
  });

  if (!authRes.ok) {
    await recordAuthFailure("login", normalizedEmail);
    return authRes;
  }

  const [, userRes] = await Promise.all([
    clearAuthFailures("login", normalizedEmail),
    deps.users.upsertEmailUser({
      supabaseUid: authRes.data.supabaseUid,
      email: authRes.data.email,
    }),
  ]);
  if (!userRes.ok) {
    return { ok: false, error: IDENTITY_CONFLICT_MESSAGE };
  }

  return {
    ok: true,
    data: {
      user: userRes.data,
    },
  };
}

export async function requestCheckoutPhoneOtp(
  input: { phone: string },
  deps: { auth: AuthProviderGateway },
): Promise<Result<{ sent: true }>> {
  const lockCheck = await checkAuthFailureLock("otp", input.phone);
  if (!lockCheck.ok) {
    return lockCheck;
  }

  const quota = await consumeOtpSendQuota(input.phone);
  if (!quota.ok) {
    return quota;
  }

  // PLACEHOLDER(Q8): Live Nigerian SMS OTP delivery awaits Q8 SMS provider configuration in Supabase Auth.
  return deps.auth.sendPhoneOtp(input.phone);
}

export async function verifyCheckoutPhoneOtp(
  input: { userId: string; phone: string; code: string },
  deps: { auth: AuthProviderGateway; users: AuthUserStore },
): Promise<Result<{ user: UserProfileSummary }>> {
  const lockCheck = await checkAuthFailureLock("otp", input.phone);
  if (!lockCheck.ok) {
    return lockCheck;
  }

  const verifyRes = await deps.auth.verifyPhoneOtp(input.phone, input.code);
  if (!verifyRes.ok) {
    await recordAuthFailure("otp", input.phone);
    return verifyRes;
  }

  await clearAuthFailures("otp", input.phone);
  const user = await deps.users.updateVerifiedPhone(
    input.userId,
    input.phone,
    verifyRes.data.verifiedAt,
  );

  return { ok: true, data: { user } };
}
