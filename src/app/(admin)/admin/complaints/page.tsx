import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { COMPLAINT_COPY } from "@/config/copy";
import { listAdminComplaints } from "@/features/complaints/repository";
import { formatKoboAsNaira } from "@/lib/money";
import { requireCustomerSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Complaints queue" };

const DECIDED_STATUSES = new Set([
  "APPROVED",
  "PARTIALLY_APPROVED",
  "REJECTED",
  "CLOSED",
]);

export default async function AdminComplaintsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const user = await requireCustomerSession();
  const allowed =
    user.role === "SUPER_ADMIN" ||
    (user.role === "ADMIN" && user.isComplaintHandler);
  if (!allowed) {
    redirect("/admin");
  }

  const { filter: rawFilter } = await searchParams;
  const filter =
    rawFilter === "open" || rawFilter === "decided" ? rawFilter : "all";
  const allComplaints = await listAdminComplaints();
  const complaints =
    filter === "open"
      ? allComplaints.filter((item) => !DECIDED_STATUSES.has(item.status))
      : filter === "decided"
        ? allComplaints.filter((item) => DECIDED_STATUSES.has(item.status))
        : allComplaints;

  return (
    <div className="flex flex-col gap-large-spacing">
      <BackLink href="/admin" label="Back to overview" />
      <header className="flex flex-col gap-small-spacing">
        <Heading as="h1" size="headline-medium">
          Complaints queue
        </Heading>
        <Text variant="body-medium" tone="muted">
          Unclaimed complaints appear first, ordered by 24-hour claim deadline.
        </Text>
        <div className="flex flex-wrap gap-small-spacing pt-extra-small-spacing">
          {(["all", "open", "decided"] as const).map((tab) => (
            <Link
              key={tab}
              href={tab === "all" ? "/admin/complaints" : `/admin/complaints?filter=${tab}`}
              className={`inline-flex min-h-[36px] items-center rounded-full px-base-spacing py-extra-small-spacing font-body text-label-medium capitalize transition-colors ${
                filter === tab
                  ? "bg-primary text-on-primary"
                  : "border border-outline-variant bg-surface text-text hover:bg-surface-variant"
              }`}
            >
              {tab}
            </Link>
          ))}
        </div>
      </header>

      {complaints.length === 0 ? (
        <Card>
          <Text variant="body-medium" tone="muted">
            No complaints in the queue.
          </Text>
        </Card>
      ) : (
        <ul className="grid gap-base-spacing">
          {complaints.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-1"
            >
              <div className="flex flex-wrap items-start justify-between gap-base-spacing">
                <div className="flex flex-col gap-extra-small-spacing">
                  <Link
                    href={`/admin/complaints/${item.id}`}
                    className="font-body text-title-medium text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {item.referenceCode} · {COMPLAINT_COPY.reasons[item.reason]}
                  </Link>
                  <Text variant="body-small" tone="muted">
                    Order {item.orderNumber} · Customer {item.customerDisplayId}{" "}
                    · {formatKoboAsNaira(item.requestedAmountKobo)}
                  </Text>
                </div>
                <div className="flex flex-wrap gap-small-spacing">
                  {DECIDED_STATUSES.has(item.status) ? (
                    <span className="inline-flex items-center rounded-full bg-secondary-container px-medium-spacing py-extra-small-spacing font-body text-label-small text-on-secondary-container">
                      Decided · {item.status.replaceAll("_", " ")}
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center rounded-full px-medium-spacing py-extra-small-spacing font-body text-label-small ${
                        item.isClaimOverdue
                          ? "bg-error-container text-on-error-container"
                          : item.claimedById
                            ? "bg-success-container text-success"
                            : "bg-primary-container text-on-primary-container"
                      }`}
                    >
                      {item.claimedById
                        ? "Claimed"
                        : item.isClaimOverdue
                          ? "Claim overdue"
                          : `${Math.max(0, item.hoursUntilClaimDeadline)}h left to claim`}
                    </span>
                  )}
                  {item.priority === "HIGH" ? (
                    <span className="inline-flex items-center rounded-full bg-error-container px-medium-spacing py-extra-small-spacing font-body text-label-small text-on-error-container">
                      High priority
                    </span>
                  ) : null}
                </div>
              </div>

              {item.latestAssessment ? (
                <div className="rounded-medium border border-outline-variant bg-background px-base-spacing py-small-spacing">
                  <Text variant="label-small" tone="muted">
                    Advisory
                  </Text>
                  <Text variant="body-small">
                    {item.latestAssessment.band ?? "Unavailable"}
                    {item.latestAssessment.score !== null
                      ? ` · Score ${item.latestAssessment.score}/100`
                      : ""}
                    {item.latestAssessment.rationale
                      ? ` · ${item.latestAssessment.rationale}`
                      : ""}
                  </Text>
                </div>
              ) : null}

              {item.codeChecks.length > 0 ? (
                <ul className="flex flex-wrap gap-extra-small-spacing">
                  {item.codeChecks.map((check) => (
                    <li
                      key={check}
                      className="rounded-full bg-surface-variant px-medium-spacing py-extra-small-spacing font-body text-label-small text-text-muted"
                    >
                      {check}
                    </li>
                  ))}
                </ul>
              ) : null}

              <Link
                href={`/admin/complaints/${item.id}`}
                className="inline-flex min-h-[44px] w-fit items-center rounded-full border border-outline-variant bg-background px-base-spacing py-small-spacing font-body text-label-large text-text hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                Open complaint
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
