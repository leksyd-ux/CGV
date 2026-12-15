import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getCurrentUserSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Reset password",
  description: "Reset your K&P account password.",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage() {
  const existingUser = await getCurrentUserSession();
  if (existingUser) {
    redirect(existingUser.onboardingCompleted ? "/dashboard" : "/onboarding");
  }

  return <ForgotPasswordForm />;
}
