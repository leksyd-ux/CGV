// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { redirect } from "next/navigation";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { getCurrentUserSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const existingUser = await getCurrentUserSession();
  if (existingUser) {
    redirect(existingUser.name ? "/dashboard" : "/onboarding");
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-base-spacing py-large-spacing">
      <EmailAuthForm />
    </main>
  );
}
