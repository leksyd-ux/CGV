import { redirect } from "next/navigation";
import { GrantAdminForm } from "@/components/admin/grant-admin-form";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { isOwner } from "@/server/auth/roles";
import { requireAdminSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff access" };

export default async function StaffPage() {
  const user = await requireAdminSession();
  if (!isOwner(user.role)) {
    redirect("/admin");
  }

  return (
    <div className="flex flex-col gap-large-spacing">
      <BackLink href="/admin" label="Back to overview" />
      <header className="flex flex-col gap-small-spacing">
        <Heading as="h1" size="headline-medium">
          Staff access
        </Heading>
        <Text variant="body-medium" tone="muted">
          Only the owner can grant admin access. Staff create a normal account
          first, then you approve them here.
        </Text>
      </header>

      <GrantAdminForm />
    </div>
  );
}
