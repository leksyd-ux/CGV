import { notFound } from "next/navigation";
import { AreaManager } from "@/components/admin/area-manager";
import { ZoneForm } from "@/components/admin/zone-form";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getAdminAreas, getAdminZone } from "@/features/admin/delivery-service";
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
  const areas = await getAdminAreas(id);

  return (
    <>
      <BackLink href="/admin/delivery" label="Back to delivery" />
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
    </>
  );
}
