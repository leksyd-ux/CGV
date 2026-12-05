"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  emailPasswordSchema,
  requestPhoneOtpSchema,
  verifyPhoneOtpSchema,
} from "@/features/auth/schemas";
import {
  requestCheckoutPhoneOtp,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  verifyCheckoutPhoneOtp,
  type AuthProviderGateway,
} from "@/features/auth/service";
import type { Result } from "@/lib/result";
import { getCurrentUserSession } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/auth/supabase";
import {
  updateUserVerifiedPhone,
  upsertEmailUser,
  type UserProfileSummary,
} from "@/server/db/user-repository";
import { logger } from "@/server/logger";

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("x-real-ip")?.trim() || "unknown";
}

function buildSupabaseGateway(): AuthProviderGateway {
  return {
    async signUpWithEmail({ email, password }) {
      const clientRes = await createSupabaseServerClient();
      if (!clientRes.ok) return clientRes;

      const { data, error } = await clientRes.data.auth.signUp({
        email,
        password,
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
      return {
        ok: true,
        data: {
          supabaseUid: data.user.id,
          email: data.user.email ?? email,
          needsEmailConfirmation: !data.session,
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

export async function signUpWithEmailAction(
  raw: unknown,
): Promise<Result<{ needsEmailConfirmation: boolean }>> {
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
  return {
    ok: true,
    data: { needsEmailConfirmation: res.data.needsEmailConfirmation },
  };
}

export async function signInWithEmailAction(
  raw: unknown,
): Promise<Result<{ redirectTo: string }>> {
  const parsed = emailPasswordSchema.safeParse(raw);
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

  if (!res.ok) return res;
  const nextRoute = res.data.user.name ? "/dashboard" : "/onboarding";
  return { ok: true, data: { redirectTo: nextRoute } };
}

export async function signOutAction(): Promise<void> {
  const gateway = buildSupabaseGateway();
  await gateway.signOut();
  redirect("/sign-in");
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

  return requestCheckoutPhoneOtp(parsed.data, { auth: buildSupabaseGateway() });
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

  return verifyCheckoutPhoneOtp(
    { userId: user.id, phone: parsed.data.phone, code: parsed.data.code },
    {
      auth: buildSupabaseGateway(),
      users: { upsertEmailUser, updateVerifiedPhone: updateUserVerifiedPhone },
    },
  );
}
