import { NextResponse, type NextRequest } from "next/server";
import { queueWelcomeSignupEmail } from "@/features/notifications/service";
import { resolveAppOrigin, sanitizeNextPath } from "@/lib/app-url";
import { writeAuditBestEffort } from "@/server/audit/write";
import { resolveOnboardingCompleted } from "@/server/auth/session";
import { createSupabaseRouteHandlerClient } from "@/server/auth/supabase";
import { upsertEmailUser } from "@/server/db/user-repository";
import { logger } from "@/server/logger";

type SupportedEmailOtpType =
  "signup" | "email" | "recovery" | "invite" | "magiclink" | "email_change";

const EMAIL_OTP_TYPES = new Set<SupportedEmailOtpType>([
  "signup",
  "email",
  "recovery",
  "invite",
  "magiclink",
  "email_change",
]);

function isSupportedEmailOtpType(
  value: string | null,
): value is SupportedEmailOtpType {
  return value !== null && EMAIL_OTP_TYPES.has(value as SupportedEmailOtpType);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = resolveAppOrigin({
    configuredUrl: process.env.NEXT_PUBLIC_APP_URL,
    forwardedProto: request.headers.get("x-forwarded-proto"),
    forwardedHost: request.headers.get("x-forwarded-host"),
    host: request.headers.get("host"),
    origin: request.headers.get("origin"),
  });
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const errorParam = searchParams.get("error");
  const safeNext = sanitizeNextPath(searchParams.get("next"));

  if (errorParam) {
    logger.warn("auth.callback.provider_error", { code: errorParam });
    const failureRoute =
      type === "recovery"
        ? "/sign-in?reason=reset"
        : "/sign-in?reason=verification_failed";
    return NextResponse.redirect(`${origin}${failureRoute}`);
  }

  const clientRes = createSupabaseRouteHandlerClient(request);
  if (!clientRes.ok) {
    return NextResponse.redirect(
      `${origin}/sign-in?reason=verification_failed`,
    );
  }

  const { client, applyCookies } = clientRes.data;
  let authUser: {
    id: string;
    email?: string | null;
    email_confirmed_at?: string | null;
  } | null = null;

  if (code) {
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      logger.warn("auth.callback.exchange_failed", {
        reason: error?.message ?? "no_user",
      });
    } else {
      authUser = data.user;
    }
  } else if (tokenHash && isSupportedEmailOtpType(type)) {
    const { data, error } = await client.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (error || !data.user) {
      logger.warn("auth.callback.verify_otp_failed", {
        reason: error?.message ?? "no_user",
      });
    } else {
      authUser = data.user;
    }
  }

  if (authUser?.email) {
    try {
      const profileRes = await upsertEmailUser({
        supabaseUid: authUser.id,
        email: authUser.email.trim().toLowerCase(),
      });

      if (profileRes.ok) {
        const isRecovery =
          type === "recovery" || safeNext === "/reset-password";

        if (!isRecovery && authUser.email_confirmed_at) {
          await writeAuditBestEffort({
            actorType: "USER",
            actorId: profileRes.data.id,
            action: "AUTH_EMAIL_VERIFIED",
            targetType: "User",
            targetId: profileRes.data.id,
          });

          const welcomeRes = await queueWelcomeSignupEmail({
            userId: profileRes.data.id,
            supabaseUid: authUser.id,
          });
          if (!welcomeRes.ok) {
            logger.warn("auth.callback.welcome_queue_failed", {
              reason: welcomeRes.error,
            });
          }
        }

        const onboardingCompleted = await resolveOnboardingCompleted(
          profileRes.data,
        );

        const destination = isRecovery
          ? "/reset-password"
          : safeNext && safeNext !== "/onboarding"
            ? safeNext
            : onboardingCompleted
              ? "/dashboard"
              : "/onboarding";

        return applyCookies(NextResponse.redirect(`${origin}${destination}`));
      }
    } catch (err) {
      logger.error("auth.callback.profile_sync_failed", {
        reason: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  const failureRoute =
    type === "recovery"
      ? "/sign-in?reason=reset"
      : "/sign-in?reason=verification_failed";
  return applyCookies(NextResponse.redirect(`${origin}${failureRoute}`));
}
