// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireCustomerSession();

  return (
    <DashboardShell
      account={{
        name: user.name,
        email: user.email,
        phone: user.phone,
        phoneVerifiedAt: user.phoneVerifiedAt,
        marketingOptIn: user.marketingOptIn,
      }}
    />
  );
}
