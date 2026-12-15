import Link from "next/link";
import { ZoneForm } from "@/components/admin/zone-form";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getAdminZones } from "@/features/admin/delivery-service";
import { formatKoboAsNaira } from "@/lib/money";
import { requireOperationsSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Delivery zones" };

export default async function DeliveryPage() {
  await requireOperationsSession();
  const zones = await getAdminZones();

  return (
    <>
      <header className="flex flex-col gap-small-spacing">
        <Heading as="h1" size="headline-medium">
          Delivery
        </Heading>
        <Text variant="body-medium" tone="muted">
          Zones, fees, and the standard 2-hour delivery slots.
        </Text>
      </header>

      <section className="flex flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <Heading as="h2" size="title-large">
            Add a delivery zone
          </Heading>
          <Text variant="body-small" tone="muted">
            Adding a zone also creates 08–10, 10–12, 12–14, 14–16, and 16–18.
          </Text>
        </div>
        <ZoneForm />
      </section>

      <section className="flex flex-col gap-base-spacing">
        <Heading as="h2" size="title-large">
          Zones
        </Heading>
        {zones.length === 0 ? (
          <p className="rounded-large border border-outline-variant bg-surface p-large-spacing font-body text-body-medium text-text-muted">
            No zones yet. Add the first zone above so customers can choose an
            address.
          </p>
        ) : (
          <ul className="flex flex-col gap-small-spacing">
            {zones.map((zone) => (
              <li
                key={zone.id}
                className="flex flex-col gap-medium-spacing rounded-large border border-outline-variant bg-surface p-base-spacing sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex flex-col gap-extra-small-spacing">
                  <div className="flex flex-wrap items-center gap-small-spacing">
                    <span className="font-body text-label-large text-text">
                      {zone.name}
                    </span>
                    <span
                      className={`rounded-small px-small-spacing py-extra-small-spacing font-body text-label-small ${
                        zone.isActive
                          ? "bg-success-container text-success"
                          : "bg-surface-variant text-text-muted"
                      }`}
                    >
                      {zone.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <span className="font-body text-body-small text-text-muted">
                    Fee {formatKoboAsNaira(zone.feeKobo)} · {zone.areaCount}{" "}
                    LGAs · {zone.windowCount} slots · {zone.addressCount}{" "}
                    addresses
                  </span>
                </div>
                <div className="flex flex-wrap gap-small-spacing">
                  <Link
                    href={`/admin/delivery/zones/${zone.id}`}
                    className="inline-flex min-h-[44px] items-center font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    Edit zone
                  </Link>
                  <Link
                    href={`/admin/delivery/capacity?zone=${zone.id}`}
                    className="inline-flex min-h-[44px] items-center font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    Set capacity
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
