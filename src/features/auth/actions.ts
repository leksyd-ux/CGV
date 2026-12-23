"use server";

import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  emailPasswordSchema,
  forgotPasswordSchema,
  ownerClaimSchema,
  ownerSetupSchema,
  requestPhoneOtpSchema,
  resetPasswordSchema,
  signInSchema,
  verifyEmailOtpSchema,
  verifyPhoneOtpSchema,
} from "@/features/auth/schemas";
import {
  requestCheckoutPhoneOtp,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  verifyCheckoutPhoneOtp,
  type AuthProviderGateway,
} from "@/features/auth/service";
import { resolveAppOrigin } from "@/lib/app-url";
import { resolveClientIp } from "@/lib/client-ip";
import type { Result } from "@/lib/result";
import { writeAuditBestEffort } from "@/server/audit/write";
import {
  consumeEmailResendQuota,
  getAuthFailureStatus,
  MAX_AUTH_FAILURES,
} from "@/server/rate-limit/service";
import {
  getCurrentUserSession,
  resolveOnboardingCompleted,
} from "@/server/auth/session";
import { canManageCatalog } from "@/server/auth/roles";
import { createSupabaseServerClient } from "@/server/auth/supabase";
import {
  countSuperAdmins,
  promoteFirstOwner,
  updateUserVerifiedPhone,
  upsertEmailUser,
  type UserProfileSummary,
} from "@/server/db/user-repository";
import { logger } from "@/server/logger";

async function getClientIp(): Promise<string> {
  return resolveClientIp(await headers());
}

async function getAppUrl(): Promise<string> {
  const hdrs = await headers();
  return resolveAppOrigin({
    configuredUrl: process.env.NEXT_PUBLIC_APP_URL,
    forwardedProto: hdrs.get("x-forwarded-proto"),
    forwardedHost: hdrs.get("x-forwarded-host"),
    host: hdrs.get("host"),
    origin: hdrs.get("origin"),
  });
}

function buildSupabaseGateway(): AuthProviderGateway {
  return {
    async signUpWithEmail({ email, password }) {
      const clientRes = await createSupabaseServerClient();
      if (!clientRes.ok) return clientRes;

      const appUrl = await getAppUrl();
      const { data, error } = await clientRes.data.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${appUrl}/auth/callback?next=/onboarding`,
        },
      });
      if (error || !data.user) {
        logger.warn("auth.signup.failed", {
          reason: error?.message ?? "no_user",
        });
        return {
          ok: false,
          error: "Could not create your account. Please check your details.",
        };
      }
      if (
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        logger.warn("auth.signup.duplicate_email");
        return {
          ok: false,
          error:
            "Could not create your account. If you already registered with this email, try signing in or resetting your password.",
        };
      }

      const needsEmailConfirmation = !data.user.email_confirmed_at;

      return {
        ok: true,
        data: {
          supabaseUid: data.user.id,
          email: data.user.email ?? email,
          needsEmailConfirmation,
        },
      };
    },

    async signInWithEmail({ email, password }) {
      const clientRes = await createSupabaseServerClient();
      if (!clientRes.ok) return clientRes;

      const { data, error } = await clientRes.data.auth.signInWithPassword({
        email,
        password,
      });
      if (error || !data.user) {
        logger.warn("auth.signin.failed", {
          reason: error?.message ?? "invalid_credentials",
        });
        if (
          error?.code === "email_not_confirmed" ||
          /email not confirmed/i.test(error?.message ?? "")
        ) {
          return {
            ok: false,
            error:
              "Email not confirmed. Enter the verification code sent to your email below.",
          };
        }
        return { ok: false, error: "Invalid email or password." };
      }
      return {
        ok: true,
        data: {
          supabaseUid: data.user.id,
          email: data.user.email ?? email,
        },
      };
    },

    async signOut() {
      const clientRes = await createSupabaseServerClient();
      if (!clientRes.ok) return clientRes;
      await clientRes.data.auth.signOut();
      return { ok: true, data: { signedOut: true } };
    },

    async sendPhoneOtp(phone) {
      const clientRes = await createSupabaseServerClient();
      if (!clientRes.ok) {
        return {
          ok: false,
          error:
            "Phone verification is a placeholder until the Nigerian SMS provider (Q8) and Supabase Auth are configured.",
        };
      }
      const { error } = await clientRes.data.auth.updateUser({ phone });
      if (error) {
        logger.warn("auth.phone_otp_send.failed", {
          phone,
          reason: error.message,
        });
        return {
          ok: false,
          error:
            "Could not send a verification code yet. Check that the SMS provider (Q8) is configured in Supabase Auth.",
        };
      }
      return { ok: true, data: { sent: true } };
    },

    async verifyPhoneOtp(phone, token) {
      const clientRes = await createSupabaseServerClient();
      if (!clientRes.ok) {
        return {
          ok: false,
          error:
            "Phone verification is a placeholder until the Nigerian SMS provider (Q8) and Supabase Auth are configured.",
        };
      }
      const { error } = await clientRes.data.auth.verifyOtp({
        phone,
        token,
        type: "phone_change",
      });
      if (error) {
        logger.warn("auth.phone_otp_verify.failed", {
          phone,
          reason: error.message,
        });
        return { ok: false, error: "Invalid or expired verification code." };
      }
      return { ok: true, data: { verifiedAt: new Date() } };
    },
  };
}

async function performEmailSignUp(
  raw: unknown,
): Promise<
  Result<{ user: UserProfileSummary; needsEmailConfirmation: boolean }>
> {
  const parsed = emailPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid email or password.",
    };
  }

  const ip = await getClientIp();
  const res = await signUpWithEmailPassword(
    { ...parsed.data, ip },
    {
      auth: buildSupabaseGateway(),
      users: { upsertEmailUser, updateVerifiedPhone: updateUserVerifiedPhone },
    },
  );

  if (!res.ok) return res;

  const userId = res.data.user.id;
  await writeAuditBestEffort({
    actorType: "USER",
    actorId: userId,
    action: "AUTH_SIGNUP",
    targetType: "User",
    targetId: userId,
    after: { needsEmailConfirmation: res.data.needsEmailConfirmation },
  });
  if (res.data.needsEmailConfirmation) {
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: userId,
      action: "AUTH_EMAIL_VERIFICATION_REQUESTED",
      targetType: "User",
      targetId: userId,
      after: { channel: "EMAIL" },
    });
  }

  return {
    ok: true,
    data: {
      user: res.data.user,
      needsEmailConfirmation: res.data.needsEmailConfirmation,
    },
  };
}

export async function signUpWithEmailAction(
  raw: unknown,
): Promise<Result<{ needsEmailConfirmation: boolean }>> {
  const res = await performEmailSignUp(raw);
  if (!res.ok) {
    return res;
  }

  return {
    ok: true,
    data: { needsEmailConfirmation: res.data.needsEmailConfirmation },
  };
}

export async function verifyEmailCodeAction(
  raw: unknown,
): Promise<Result<{ verified: true; redirectTo?: string }>> {
  const parsed = verifyEmailOtpSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid code." };
  }

  const user = await getCurrentUserSession();
  const email = user?.email ?? parsed.data.email;
  if (!email) {
    return { ok: false, error: "Enter your email address to verify the code." };
  }
  if (user?.emailVerifiedAt) {
    return { ok: true, data: { verified: true } };
  }

  const clientRes = await createSupabaseServerClient();
  if (!clientRes.ok) return clientRes;

  const { data, error } = await clientRes.data.auth.verifyOtp({
    email,
    token: parsed.data.code,
    type: "signup",
  });
  if (error || !data.user) {
    logger.warn("auth.email_code_verify.failed", {
      reason: error?.message ?? "invalid_code",
    });
    return { ok: false, error: "Invalid or expired code. Check the code and try again." };
  }

  await writeAuditBestEffort({
    actorType: "USER",
    actorId: data.user.id,
    action: "AUTH_EMAIL_VERIFIED",
    targetType: "User",
    targetId: data.user.id,
    after: { channel: "EMAIL_CODE" },
  });

  const verifiedUser = await getCurrentUserSession();
  const redirectTo =
    verifiedUser && !verifiedUser.onboardingCompletedAt && !verifiedUser.name
      ? "/onboarding"
      : "/dashboard";

  return { ok: true, data: { verified: true, redirectTo } };
}

export async function resendEmailVerificationCodeAction(
  raw?: unknown,
): Promise<Result<{ sent: true }>> {
  const user = await getCurrentUserSession();
  if (user?.emailVerifiedAt) {
    return { ok: true, data: { sent: true } };
  }
  const parsed = forgotPasswordSchema.safeParse(raw ?? {});
  const email = user?.email ?? (parsed.success ? parsed.data.email : null);
  if (!email) {
    return { ok: false, error: "Enter your email address to resend the code." };
  }
  return resendEmailVerificationAction({ email });
}

async function performEmailSignIn(
  raw: unknown,
): Promise<Result<{ user: UserProfileSummary; redirectTo: string }>> {
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid email or password.",
    };
  }

  const ip = await getClientIp();
  const res = await signInWithEmailPassword(
    { ...parsed.data, ip },
    {
      auth: buildSupabaseGateway(),
      users: { upsertEmailUser, updateVerifiedPhone: updateUserVerifiedPhone },
    },
  );

  if (!res.ok) {
    await writeAuditBestEffort({
      actorType: "SYSTEM",
      action: "AUTH_SIGNIN_FAILED",
      targetType: "Auth",
      targetId: "signin",
      after: { reason: res.error },
    });
    return res;
  }

  await writeAuditBestEffort({
    actorType: "USER",
    actorId: res.data.user.id,
    action: "AUTH_SIGNIN",
    targetType: "User",
    targetId: res.data.user.id,
  });

  const onboardingCompleted = await resolveOnboardingCompleted(res.data.user);
  const nextRoute = onboardingCompleted ? "/dashboard" : "/onboarding";
  return {
    ok: true,
    data: { user: res.data.user, redirectTo: nextRoute },
  };
}

export async function signInWithEmailAction(
  raw: unknown,
): Promise<Result<{ redirectTo: string }>> {
  const res = await performEmailSignIn(raw);
  if (!res.ok) {
    return res;
  }

  return { ok: true, data: { redirectTo: res.data.redirectTo } };
}

/**
 * Uses the same Supabase email/password sign-in as customers. Only a catalog
 * staff role is redirected into the admin area; everyone else continues to the
 * normal customer destination (R30).
 */
export async function signInAdminWithEmailAction(
  raw: unknown,
): Promise<Result<{ redirectTo: string }>> {
  const res = await performEmailSignIn(raw);
  if (!res.ok) {
    return res;
  }

  return {
    ok: true,
    data: {
      redirectTo: canManageCatalog(res.data.user.role)
        ? "/admin"
        : res.data.redirectTo,
    },
  };
}

function setupTokenMatches(candidate: string): boolean {
  const expected = process.env.ADMIN_SETUP_TOKEN?.trim();
  if (!expected) {
    return false;
  }

  const candidateBytes = Buffer.from(candidate, "utf8");
  const expectedBytes = Buffer.from(expected, "utf8");
  return (
    candidateBytes.length === expectedBytes.length &&
    timingSafeEqual(candidateBytes, expectedBytes)
  );
}

/**
 * One-time first-owner setup. This is the only path that can create a
 * SUPER_ADMIN without an existing owner, and it closes as soon as one exists.
 */
export async function createFirstOwnerAction(
  raw: unknown,
): Promise<Result<{ needsEmailConfirmation: boolean; redirectTo: string }>> {
  const parsed = ownerSetupSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the setup details.",
    };
  }

  if (!setupTokenMatches(parsed.data.token)) {
    return { ok: false, error: "The owner setup code is not valid." };
  }

  try {
    if ((await countSuperAdmins()) > 0) {
      return {
        ok: false,
        error: "Owner setup is already complete. Please sign in instead.",
      };
    }

    const signUp = await performEmailSignUp({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (!signUp.ok) {
      return signUp;
    }

    const promotion = await promoteFirstOwner(signUp.data.user.id);
    if (!promotion.promoted) {
      return {
        ok: false,
        error: "Owner setup is already complete. Please sign in instead.",
      };
    }

    await writeAuditBestEffort({
      actorType: "USER",
      actorId: signUp.data.user.id,
      action: "USER_ROLE_GRANT",
      targetType: "User",
      targetId: signUp.data.user.id,
      before: { role: promotion.previousRole },
      after: { role: "SUPER_ADMIN" },
    });

    return {
      ok: true,
      data: {
        needsEmailConfirmation: signUp.data.needsEmailConfirmation,
        redirectTo: "/admin",
      },
    };
  } catch (err) {
    logger.error("auth.owner_setup.failed", {
      reason: err instanceof Error ? err.message : "unknown",
    });
    return {
      ok: false,
      error: "Owner setup could not be completed. Please try again.",
    };
  }
}

/** Promote the currently signed-in account to owner if setup is still open. */
export async function claimOwnerAccessAction(
  raw: unknown,
): Promise<Result<{ redirectTo: string }>> {
  const parsed = ownerClaimSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter the owner setup code.",
    };
  }

  if (!setupTokenMatches(parsed.data.token)) {
    return { ok: false, error: "The owner setup code is not valid." };
  }

  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Sign in first, then claim owner access." };
  }

  try {
    const promotion = await promoteFirstOwner(user.id);
    if (!promotion.promoted) {
      return {
        ok: false,
        error: "Owner access has already been claimed. Please sign in instead.",
      };
    }

    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "USER_ROLE_GRANT",
      targetType: "User",
      targetId: user.id,
      before: { role: promotion.previousRole },
      after: { role: "SUPER_ADMIN" },
    });

    return { ok: true, data: { redirectTo: "/admin" } };
  } catch (err) {
    logger.error("auth.owner_claim.failed", {
      reason: err instanceof Error ? err.message : "unknown",
    });
    return {
      ok: false,
      error: "Owner access could not be claimed. Please try again.",
    };
  }
}

export async function signOutAction(): Promise<void> {
  const user = await getCurrentUserSession();
  const gateway = buildSupabaseGateway();
  await gateway.signOut();
  if (user) {
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "AUTH_SIGNOUT",
      targetType: "User",
      targetId: user.id,
    });
  }
  redirect("/sign-in");
}

export async function requestPasswordResetAction(
  raw: unknown,
): Promise<Result<{ sent: true }>> {
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const ip = await getClientIp();
  // Reuse login IP quota to limit abuse (PRD 7.2 intent).
  const { consumeLoginIpQuota } = await import("@/server/rate-limit/service");
  const quota = await consumeLoginIpQuota(ip);
  if (!quota.ok) return quota;

  const clientRes = await createSupabaseServerClient();
  if (!clientRes.ok) return clientRes;

  const appUrl = await getAppUrl();
  const email = parsed.data.email.trim().toLowerCase();
  const { error } = await clientRes.data.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/auth/callback?type=recovery&next=/reset-password`,
  });

  if (error) {
    logger.warn("auth.password_reset_request.failed", {
      reason: error.message,
    });
    // Do not reveal account existence.
  }

  await writeAuditBestEffort({
    actorType: "SYSTEM",
    action: "AUTH_PASSWORD_RESET_REQUESTED",
    targetType: "Auth",
    targetId: "password_reset",
    after: { channel: "EMAIL" },
  });

  return { ok: true, data: { sent: true } };
}

export async function resendEmailVerificationAction(
  raw: unknown,
): Promise<Result<{ sent: true }>> {
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  // 3 per email per hour, stored in RateLimit (R34).
  const quota = await consumeEmailResendQuota(parsed.data.email);
  if (!quota.ok) return quota;

  const clientRes = await createSupabaseServerClient();
  if (!clientRes.ok) return clientRes;

  const appUrl = await getAppUrl();
  const { error } = await clientRes.data.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    logger.warn("auth.email_verification_resend.failed", {
      reason: error.message,
    });
    // Do not reveal account existence.
  }

  await writeAuditBestEffort({
    actorType: "SYSTEM",
    action: "AUTH_EMAIL_VERIFICATION_REQUESTED",
    targetType: "Auth",
    targetId: "resend",
    after: { channel: "EMAIL" },
  });

  return { ok: true, data: { sent: true } };
}

export async function resetPasswordAction(
  raw: unknown,
): Promise<Result<{ redirectTo: string }>> {
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid password.",
    };
  }

  const user = await getCurrentUserSession();
  if (!user) {
    return {
      ok: false,
      error:
        "Your reset link is invalid or has expired. Please request a new one.",
    };
  }

  const clientRes = await createSupabaseServerClient();
  if (!clientRes.ok) return clientRes;

  const { error } = await clientRes.data.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    logger.warn("auth.password_reset.failed", { reason: error.message });
    return {
      ok: false,
      error: "Could not update your password. Please request a new reset link.",
    };
  }

  await writeAuditBestEffort({
    actorType: "USER",
    actorId: user.id,
    action: "AUTH_PASSWORD_CHANGED",
    targetType: "User",
    targetId: user.id,
  });

  return {
    ok: true,
    data: {
      redirectTo: user.onboardingCompleted ? "/dashboard" : "/onboarding",
    },
  };
}

export async function requestPhoneOtpAction(
  raw: unknown,
): Promise<Result<{ sent: true }>> {
  // CS-18, R30: Verify session on the server before running any action.
  const user = await getCurrentUserSession();
  if (!user) {
    return {
      ok: false,
      error: "Please sign in before verifying your phone number.",
    };
  }

  const parsed = requestPhoneOtpSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Enter a valid +234 phone number.",
    };
  }

  const result = await requestCheckoutPhoneOtp(parsed.data, {
    auth: buildSupabaseGateway(),
  });

  if (result.ok) {
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "AUTH_PHONE_OTP_REQUESTED",
      targetType: "User",
      targetId: user.id,
      after: { channel: "SMS" },
    });
  } else {
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "AUTH_PHONE_OTP_REQUEST_FAILED",
      targetType: "User",
      targetId: user.id,
      after: { reason: result.error },
    });
  }

  return result;
}

export async function getPhoneOtpAttemptsAction(
  raw: unknown,
): Promise<
  Result<{ attempts: number; maxAttempts: number; blockedUntil: string | null }>
> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = requestPhoneOtpSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid +234 phone number." };
  }

  const status = await getAuthFailureStatus("otp", parsed.data.phone);
  return {
    ok: true,
    data: {
      attempts: status.count,
      maxAttempts: MAX_AUTH_FAILURES,
      blockedUntil: status.blockedUntil?.toISOString() ?? null,
    },
  };
}

export async function verifyPhoneOtpAction(
  raw: unknown,
): Promise<Result<{ user: UserProfileSummary }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return {
      ok: false,
      error: "Please sign in before verifying your phone number.",
    };
  }

  const parsed = verifyPhoneOtpSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Invalid phone number or verification code.",
    };
  }

  const result = await verifyCheckoutPhoneOtp(
    { userId: user.id, phone: parsed.data.phone, code: parsed.data.code },
    {
      auth: buildSupabaseGateway(),
      users: { upsertEmailUser, updateVerifiedPhone: updateUserVerifiedPhone },
    },
  );

  if (result.ok) {
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "AUTH_PHONE_VERIFIED",
      targetType: "User",
      targetId: user.id,
    });
  } else {
    const status = await getAuthFailureStatus("otp", parsed.data.phone);
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "AUTH_PHONE_VERIFICATION_FAILED",
      targetType: "User",
      targetId: user.id,
      after: {
        reason: result.error,
        attempts: status.count,
        blockedUntil: status.blockedUntil?.toISOString() ?? null,
      },
    });
  }

  return result;
}
