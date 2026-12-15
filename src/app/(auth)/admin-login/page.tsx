import { redirect } from "next/navigation";
import { OwnerSetupForm } from "@/components/admin/owner-setup-form";
import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { signInAdminWithEmailAction } from "@/features/auth/actions";
import { canManageCatalog } from "@/server/auth/roles";
import { getCurrentUserSession } from "@/server/auth/session";
import { countSuperAdmins } from "@/server/db/user-repository";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Admin access",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const [existingUser, superAdminCount] = await Promise.all([
    getCurrentUserSession(),
    countSuperAdmins(),
  ]);
  const setupEnabled = Boolean(process.env.ADMIN_SETUP_TOKEN?.trim());

  if (existingUser) {
    if (canManageCatalog(existingUser.role)) {
      redirect("/admin");
    }
    if (superAdminCount === 0) {
      return (
        <OwnerSetupForm
          mode="claim"
          email={existingUser.email}
          setupEnabled={setupEnabled}
        />
      );
    }
    redirect(existingUser.onboardingCompleted ? "/dashboard" : "/onboarding");
  }

  if (superAdminCount === 0) {
    return <OwnerSetupForm mode="create" setupEnabled={setupEnabled} />;
  }

  return (
    <EmailAuthForm
      mode="sign-in"
      signInAction={signInAdminWithEmailAction}
      showModeSwitch={false}
    />
  );
}
