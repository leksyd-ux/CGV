import { redirect } from "next/navigation";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { getCurrentUserSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Sign in",
  description:
    "Sign in to your K&P account to order from the Kitchen or Pantry.",
  robots: { index: false, follow: false },
};

type SignInPageProps = {
  searchParams: Promise<{ error?: string; reason?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const existingUser = await getCurrentUserSession();
  if (existingUser) {
    redirect(existingUser.onboardingCompleted ? "/dashboard" : "/onboarding");
  }

  const params = await searchParams;
  const notice =
    params.reason === "reset"
      ? "Your reset link is invalid or has expired. Please request a new one."
      : null;
  const error =
    params.reason === "verification_failed" || Boolean(params.error)
      ? "We couldn't verify that link. Please try signing in or request a new link."
      : null;

  return (
    <EmailAuthForm mode="sign-in" initialError={error} initialNotice={notice} />
  );
}
