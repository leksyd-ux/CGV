// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
// PLACEHOLDER(Q8): Nigerian SMS provider for Supabase Auth phone OTP is pending Q8 resolution.
import { VerifyPhoneForm } from "@/components/auth/verify-phone-form";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function VerifyPhonePage() {
  const user = await requireCustomerSession();

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-base-spacing py-large-spacing">
      <VerifyPhoneForm
        currentPhone={user.phone}
        isVerified={Boolean(user.phone && user.phoneVerifiedAt)}
      />
    </main>
  );
}
