import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getRecentAuditLogs } from "@/features/admin/operations-service";
import { requireAdminSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Audit log" };

const DATE_TIME = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});

function humanize(action: string): string {
  return action.replaceAll("_", " ").toLowerCase();
}

export default async function AuditPage() {
  await requireAdminSession();
  const logs = await getRecentAuditLogs();

  return (
    <>
      <BackLink href="/admin" label="Back to overview" />
      <header className="flex flex-col gap-small-spacing">
        <Heading as="h1" size="headline-medium">
          Audit log
        </Heading>
        <Text variant="body-medium" tone="muted">
          Append-only record of admin, customer, system, and webhook actions.
          Entries cannot be edited or deleted.
        </Text>
      </header>

      {logs.length === 0 ? (
        <p className="rounded-large border border-outline-variant bg-surface p-large-spacing font-body text-body-medium text-text-muted">
          No audit entries yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-small-spacing">
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex flex-col gap-small-spacing rounded-large border border-outline-variant bg-surface p-base-spacing sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-extra-small-spacing">
                <span className="font-body text-label-large text-text">
                  {humanize(log.action)}
                </span>
                <span className="truncate font-body text-body-small text-text-muted">
                  {log.targetType} · {log.targetId.slice(0, 8)}
                </span>
              </div>
              <div className="flex flex-col gap-extra-small-spacing sm:items-end">
                <span className="font-body text-body-small text-text">
                  {log.actorName ?? log.actorType}
                </span>
                <span className="font-body text-body-small text-text-muted">
                  {DATE_TIME.format(log.createdAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
