import { notFound } from "next/navigation";
import { AreaManager } from "@/components/admin/area-manager";
import { SeedWindowsButton } from "@/components/admin/seed-windows-button";
import { ZoneForm } from "@/components/admin/zone-form";
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import {
  getAdminAreas,
  getAdminWindows,
  getAdminZone,
} from "@/features/admin/delivery-service";
import { requireOperationsSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit delivery zone" };

export default async function EditZonePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOperationsSession();
  const { id } = await params;
  const zone = await getAdminZone(id);
  if (!zone) {
    notFound();
  }
  const [windows, areas] = await Promise.all([
    getAdminWindows(id),
    getAdminAreas(id),
  ]);

  return (
    <>
      <Heading as="h1" size="headline-medium">
        Edit zone
      </Heading>

      <section className="rounded-large border border-outline-variant bg-surface p-large-spacing">
        <ZoneForm zone={zone} />
      </section>

      <section className="flex flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <Heading as="h2" size="title-large">
            Coverage LGAs
          </Heading>
          <Text variant="body-small" tone="muted">
            Local Government Areas customers can choose under this zone.
            Existing addresses without an LGA stay valid.
          </Text>
        </div>
        <AreaManager zoneId={id} initialAreas={areas} />
      </section>

      <section className="flex flex-col gap-base-spacing">
        <div className="flex flex-wrap items-end justify-between gap-small-spacing">
          <div className="flex flex-col gap-extra-small-spacing">
            <Heading as="h2" size="title-large">
              Delivery slots
            </Heading>
            <Text variant="body-small" tone="muted">
              Capacity is set per slot and date.
            </Text>
          </div>
          <SeedWindowsButton zoneId={id} />
        </div>

        {windows.length === 0 ? (
          <p className="rounded-large border border-outline-variant bg-surface p-large-spacing font-body text-body-medium text-text-muted">
            No slots yet. Add the standard 2-hour slots above.
          </p>
        ) : (
          <ul className="flex flex-col gap-small-spacing">
            {windows.map((window) => (
              <li
                key={window.id}
                className="flex flex-wrap items-center justify-between gap-small-spacing rounded-medium bg-surface-variant px-base-spacing py-small-spacing"
              >
                <span className="font-body text-label-large text-text">
                  {window.label}
                </span>
                <span className="font-body text-body-small text-text-muted">
                  {window.startTime}–{window.endTime} ·{" "}
                  {window.isActive ? "Active" : "Inactive"}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div>
          <ButtonLink
            href={`/admin/delivery/capacity?zone=${id}`}
            variant="secondary"
          >
            Set capacity for a date
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
