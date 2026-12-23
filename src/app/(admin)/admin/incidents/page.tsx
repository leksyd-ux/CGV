import { IncidentForm } from "@/components/admin/incident-form";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getFoodIncidents } from "@/features/admin/operations-service";
import { formatProfileDate } from "@/lib/format-date";
import { requireAdminSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Food incidents" };

export default async function IncidentsPage() {
  await requireAdminSession();
  const incidents = await getFoodIncidents();

  return (
    <>
      <BackLink href="/admin" label="Back to overview" />
      <header className="flex flex-col gap-small-spacing">
        <Heading as="h1" size="headline-medium">
          Food safety incidents
        </Heading>
        <Text variant="body-medium" tone="muted">
          Visible to admins only. Do not include customer names, phone numbers,
          or addresses.
        </Text>
      </header>

      <section className="rounded-large border border-outline-variant bg-surface p-large-spacing">
        <IncidentForm />
      </section>

      <section className="flex flex-col gap-base-spacing">
        <Heading as="h2" size="title-large">
          Recent incidents
        </Heading>
        {incidents.length === 0 ? (
          <p className="rounded-large border border-outline-variant bg-surface p-large-spacing font-body text-body-medium text-text-muted">
            No incidents recorded.
          </p>
        ) : (
          <ul className="flex flex-col gap-small-spacing">
            {incidents.map((incident) => (
              <li
                key={incident.id}
                className="flex flex-col gap-small-spacing rounded-large border border-outline-variant bg-surface p-base-spacing"
              >
                <div className="flex flex-wrap items-center justify-between gap-small-spacing">
                  <span className="font-body text-label-large text-text">
                    {incident.occurredAt
                      ? formatProfileDate(incident.occurredAt)
                      : "Unknown date"}
                  </span>
                  <span className="font-body text-body-small text-text-muted">
                    {incident.reportedByName ?? "Staff"} ·{" "}
                    {formatProfileDate(incident.createdAt)}
                  </span>
                </div>
                <Text variant="body-medium">{incident.description}</Text>
                <Text variant="body-small" tone="muted">
                  Action: {incident.actionTaken}
                </Text>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
