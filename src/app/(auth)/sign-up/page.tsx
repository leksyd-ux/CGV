import { redirect } from "next/navigation";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { getCurrentUserSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Create account",
  description:
    "Create a K&P account to order homemade meals and pantry goods in Lagos.",
  robots: { index: false, follow: false },
};

export default async function SignUpPage() {
  const existingUser = await getCurrentUserSession();
  if (existingUser) {
    redirect(existingUser.onboardingCompleted ? "/dashboard" : "/onboarding");
  }

  return <EmailAuthForm mode="sign-up" />;
}
