import { notFound } from "next/navigation";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { findCustomerComplaintStatus } from "@/features/complaints/repository";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Complaint status" };

const STATUS_BADGE_CLASSES = {
  "Under review": "bg-primary-container text-on-primary-container",
  Approved: "bg-success-container text-success",
  Rejected: "bg-error-container text-on-error-container",
} as const;

/**
 * D-C4, D-C5, FR-060, SEC-04: Customer complaint status page.
 * Renders ONLY displayId, referenceCode, statusLabel, and decision reason (after decision).
 * Never renders score, band, flags, AI summary, admin name, photos, or UUIDs.
 */
export default async function ComplaintStatusPage({
  params,
}: {
  params: Promise<{ referenceCode: string }>;
}) {
  const user = await requireCustomerSession();
  const { referenceCode } = await params;
  const complaint = await findCustomerComplaintStatus(user.id, referenceCode);

  // Anti-enumeration (SEC-04): missing and non-owner both return 404 Not found.
  if (!complaint) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav activeSection="orders" profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-3xl flex-col gap-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <BackLink href="/orders" label="Back to orders" />

        <header className="flex flex-col gap-small-spacing">
          <Heading as="h1" size="headline-medium">
            Complaint status
          </Heading>
        </header>

        <Card>
          <dl className="flex flex-col divide-y divide-outline-variant">
            <div className="flex flex-col gap-extra-small-spacing py-base-spacing first:pt-0 sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-body text-label-medium text-text-muted">
                Customer ID
              </dt>
              <dd className="font-body text-title-small text-text">
                {complaint.displayId}
              </dd>
            </div>
            <div className="flex flex-col gap-extra-small-spacing py-base-spacing sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-body text-label-medium text-text-muted">
                Complaint reference
              </dt>
              <dd className="font-body text-title-small text-text">
                {complaint.referenceCode}
              </dd>
            </div>
            <div className="flex flex-col gap-extra-small-spacing py-base-spacing last:pb-0 sm:flex-row sm:items-center sm:justify-between">
              <dt className="font-body text-label-medium text-text-muted">
                Status
              </dt>
              <dd>
                <span
                  className={`inline-flex items-center rounded-full px-medium-spacing py-extra-small-spacing font-body text-label-small ${STATUS_BADGE_CLASSES[complaint.statusLabel]}`}
                >
                  {complaint.statusLabel}
                </span>
              </dd>
            </div>
            {complaint.decisionReason ? (
              <div className="flex flex-col gap-extra-small-spacing py-base-spacing last:pb-0">
                <dt className="font-body text-label-medium text-text-muted">
                  Decision reason
                </dt>
                <dd>
                  <Text variant="body-medium">{complaint.decisionReason}</Text>
                </dd>
              </div>
            ) : null}
          </dl>
        </Card>
      </main>
    </div>
  );
}
