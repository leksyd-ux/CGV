import Link from "next/link";
import { CapacityForm } from "@/components/admin/capacity-form";
import { SeedWindowsButton } from "@/components/admin/seed-windows-button";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import {
  getAdminWindows,
  getAdminZones,
  getZoneCapacity,
} from "@/features/admin/delivery-service";
import { getNextDeliveryDate, toDateKey } from "@/lib/lagos-delivery";
import { requireOperationsSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Delivery capacity" };

const FIELD_CLASSES =
  "min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function isDateKey(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export default async function CapacityPage({
  searchParams,
}: {
  searchParams: Promise<{ zone?: string; date?: string }>;
}) {
  await requireOperationsSession();
  const params = await searchParams;
  const zones = await getAdminZones();
  const zone = zones.find((item) => item.id === params.zone) ?? zones[0];
  const defaultDate = toDateKey(getNextDeliveryDate().date);
  const dateKey = isDateKey(params.date) ? params.date : defaultDate;
  const windows = zone ? await getAdminWindows(zone.id) : [];
  const rows = zone
    ? await getZoneCapacity(zone.id, new Date(`${dateKey}T00:00:00.000Z`))
    : [];

  return (
    <>
      <header className="flex flex-col gap-small-spacing">
        <Heading as="h1" size="headline-medium">
          Delivery capacity
        </Heading>
        <Text variant="body-medium" tone="muted">
          Set a whole-number capacity for each slot and date. Zero closes the
          slot.
        </Text>
      </header>

      {zones.length === 0 ? (
        <p className="rounded-large border border-outline-variant bg-surface p-large-spacing font-body text-body-medium text-text-muted">
          No zones yet.{" "}
          <Link
            href="/admin/delivery"
            className="text-text underline decoration-outline underline-offset-4 hover:decoration-text"
          >
            Add a zone
          </Link>{" "}
          first.
        </p>
      ) : (
        <>
          <form
            method="get"
            className="grid gap-small-spacing rounded-large border border-outline-variant bg-surface p-base-spacing sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
          >
            <div className="flex flex-col gap-extra-small-spacing">
              <label
                htmlFor="capacity-zone"
                className="font-body text-label-large text-text"
              >
                Zone
              </label>
              <select
                id="capacity-zone"
                name="zone"
                defaultValue={zone?.id}
                className={FIELD_CLASSES}
              >
                {zones.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-extra-small-spacing">
              <label
                htmlFor="capacity-date"
                className="font-body text-label-large text-text"
              >
                Date
              </label>
              <input
                id="capacity-date"
                name="date"
                type="date"
                defaultValue={dateKey}
                className={FIELD_CLASSES}
              />
            </div>
            <Button type="submit" variant="secondary">
              View capacity
            </Button>
          </form>

          {!zone ? null : windows.length === 0 ? (
            <div className="flex flex-col items-start gap-small-spacing rounded-large border border-outline-variant bg-surface p-large-spacing">
              <Text variant="body-medium" tone="muted">
                This zone has no delivery slots yet.
              </Text>
              <SeedWindowsButton zoneId={zone.id} />
            </div>
          ) : (
            <CapacityForm zoneId={zone.id} date={dateKey} rows={rows} />
          )}
        </>
      )}
    </>
  );
}
