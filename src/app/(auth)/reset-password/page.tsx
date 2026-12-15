import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getCurrentUserSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Set new password",
  description: "Choose a new password for your K&P account.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const user = await getCurrentUserSession();
  if (!user) {
    redirect("/sign-in?reason=reset");
  }
  return <ResetPasswordForm />;
}
