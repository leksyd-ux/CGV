import { notFound, redirect } from "next/navigation";
import { ClaimDecisionPanel } from "@/components/admin/complaints/claim-decision-panel";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { COMPLAINT_COPY } from "@/config/copy";
import { findAdminComplaintById } from "@/features/complaints/repository";
import { formatKoboAsNaira } from "@/lib/money";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Review complaint" };

export default async function AdminComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCustomerSession();
  const allowed =
    user.role === "SUPER_ADMIN" ||
    (user.role === "ADMIN" && user.isComplaintHandler);
  if (!allowed) {
    redirect("/admin");
  }

  const { id } = await params;
  const complaint = await findAdminComplaintById(id);
  if (!complaint) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-large-spacing">
      <BackLink href="/admin/complaints" label="Back to queue" />

      <header className="flex flex-col gap-small-spacing">
        <div className="flex flex-wrap items-center gap-small-spacing">
          <Heading as="h1" size="headline-medium">
            {complaint.referenceCode}
          </Heading>
          <span className="inline-flex items-center rounded-full bg-secondary-container px-medium-spacing py-extra-small-spacing font-body text-label-small text-on-secondary-container">
            {complaint.status.replaceAll("_", " ")}
          </span>
        </div>
        <Text variant="body-medium" tone="muted">
          {COMPLAINT_COPY.reasons[complaint.reason]} · Order{" "}
          {complaint.orderNumber} · Customer {complaint.customerDisplayId} ·{" "}
          {formatKoboAsNaira(complaint.requestedAmountKobo)}
        </Text>
      </header>

      <div className="grid gap-large-spacing lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
        <div className="flex flex-col gap-large-spacing">
          <Card>
            <div className="flex flex-col gap-base-spacing">
              <Heading as="h2" size="title-large">
                Customer evidence
              </Heading>
              {complaint.points.length > 0 ? (
                <ul className="list-disc space-y-small-spacing pl-large-spacing">
                  {complaint.points.map((point, index) => (
                    <li key={`${index}-${point}`}>
                      <Text variant="body-medium">{point}</Text>
                    </li>
                  ))}
                </ul>
              ) : (
                <Text variant="body-small" tone="muted">
                  No written points supplied.
                </Text>
              )}
              <Text variant="body-small" tone="muted">
                Photos attached: {complaint.photoCount} · Prior claims:{" "}
                {complaint.priorClaimCount}
              </Text>
            </div>
          </Card>

          <Card>
            <div className="flex flex-col gap-small-spacing">
              <div className="flex items-center justify-between gap-small-spacing">
                <Heading as="h2" size="title-large">
                  K&amp;P Assistant
                </Heading>
                <span className="rounded-full bg-secondary-container px-medium-spacing py-extra-small-spacing font-body text-label-small text-on-secondary-container">
                  Advisory
                </span>
              </div>
              {complaint.latestAssessment ? (
                <>
                  <Text variant="body-medium">
                    Band: {complaint.latestAssessment.band ?? "Unavailable"}
                    {complaint.latestAssessment.score !== null
                      ? ` · Score: ${complaint.latestAssessment.score}/100`
                      : ""}
                  </Text>
                  {complaint.latestAssessment.rationale ? (
                    <Text variant="body-small" tone="muted">
                      {complaint.latestAssessment.rationale}
                    </Text>
                  ) : null}
                  {complaint.latestAssessment.flags.length > 0 ? (
                    <ul className="flex flex-wrap gap-extra-small-spacing">
                      {complaint.latestAssessment.flags.map((flag) => (
                        <li
                          key={flag}
                          className="rounded-full bg-surface-variant px-medium-spacing py-extra-small-spacing font-body text-label-small text-text-muted"
                        >
                          {flag}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </>
              ) : (
                <Text variant="body-small" tone="muted">
                  {process.env.AI_COMPLAINTS_ENABLED === "true"
                    ? "Pending AI advisory assessment. Scheduled jobs will populate the score, band, and rationale."
                    : "AI advisory summary is currently off (requires AI_COMPLAINTS_ENABLED=true and Q28 approval)."}
                </Text>
              )}
            </div>
          </Card>

          {complaint.status === "APPROVED" ||
          complaint.status === "PARTIALLY_APPROVED" ||
          complaint.status === "REJECTED" ||
          complaint.status === "CLOSED" ? (
            <Card>
              <div className="flex flex-col gap-small-spacing">
                <Heading as="h2" size="title-large">
                  Decision status
                </Heading>
                <Text variant="body-medium">
                  Resolved: {complaint.status.replaceAll("_", " ")}
                </Text>
              </div>
            </Card>
          ) : null}
        </div>

        <ClaimDecisionPanel
          claimId={complaint.id}
          currentAdminId={user.id}
          claimedById={complaint.claimedById}
          maxRefundKobo={complaint.subOrderSubtotalKobo}
        />
      </div>
    </div>
  );
}
