// PLACEHOLDER(Q8): Nigerian SMS provider for Supabase Auth phone OTP is pending Q8 resolution.
import { VerifyPhoneForm } from "@/components/auth/verify-phone-form";
import { CustomerPageHeader } from "@/components/customer/customer-page-header";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify your phone" };

export default async function VerifyPhonePage() {
  const user = await requireCustomerSession();

  return (
    <main id="main-content" className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-base-spacing py-large-spacing sm:px-extra-large-spacing">
        <CustomerPageHeader />
        <div className="flex flex-1 items-start justify-center py-very-large-spacing">
          <VerifyPhoneForm
            currentPhone={user.phone}
            isVerified={Boolean(user.phone && user.phoneVerifiedAt)}
          />
        </div>
      </div>
    </main>
  );
}
