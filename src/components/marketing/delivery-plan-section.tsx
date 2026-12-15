import Link from "next/link";
import { CalendarIcon, ClockIcon, PantryIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/reactbits/reveal";
import { formatDeliveryDate, getNextDeliveryDate } from "@/lib/lagos-delivery";

const SCHEDULE_ROWS = [
  {
    order: "Monday–Wednesday, before 12:00",
    delivery: "Thursday",
  },
  {
    order: "Wednesday after 12:00–Friday, before 12:00",
    delivery: "Saturday",
  },
  {
    order: "Friday after 12:00–Sunday",
    delivery: "Monday",
  },
] as const;

export function DeliveryPlanSection() {
  const nextDelivery = getNextDeliveryDate();
  const nextDeliveryLabel = formatDeliveryDate(nextDelivery.date);

  return (
    <section
      id="delivery"
      aria-labelledby="delivery-heading"
      className="border-y border-outline-variant bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-base-spacing py-very-large-spacing sm:px-extra-large-spacing">
        <Reveal>
          <div className="max-w-2xl">
            <p className="font-body text-label-small uppercase text-secondary">
              Delivery, without surprises
            </p>
            <h2
              id="delivery-heading"
              className="mt-small-spacing text-balance font-display text-headline-large text-on-background sm:text-display-small"
            >
              Scheduled days. A window you choose.
            </h2>
            <p className="mt-base-spacing font-body text-body-large text-text-muted">
              K&amp;P delivers on set days across Lagos. Pick an open two-hour
              window at checkout and see the total before you pay.
            </p>
          </div>
        </Reveal>

        <div className="mt-very-large-spacing grid gap-base-spacing lg:grid-cols-3">
          <Reveal delay={0} y={24} className="h-full">
            <article className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-primary-container/60 p-large-spacing">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-medium bg-primary text-on-primary"
              >
                <CalendarIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-body text-label-small uppercase text-on-primary-container">
                  Next delivery day
                </p>
                <p className="mt-small-spacing font-display text-headline-medium text-on-surface">
                  {nextDeliveryLabel}
                </p>
              </div>
              <p className="mt-auto font-body text-body-medium text-on-primary-container">
                Choose a two-hour delivery window that still has capacity when
                you check out.
              </p>
            </article>
          </Reveal>

          <Reveal delay={1} y={24} className="h-full">
            <article className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-background p-large-spacing">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-medium bg-surface-variant text-on-surface"
              >
                <ClockIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-body text-label-small uppercase text-text-muted">
                  Order cutoffs · Lagos time
                </p>
                <ul className="mt-small-spacing flex flex-col divide-y divide-outline-variant">
                  {SCHEDULE_ROWS.map((row) => (
                    <li
                      key={row.order}
                      className="flex flex-col gap-extra-small-spacing py-small-spacing first:pt-0 last:pb-0"
                    >
                      <span className="font-body text-body-small text-text-muted">
                        {row.order}
                      </span>
                      <span className="font-body text-title-small text-on-surface">
                        → {row.delivery}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </Reveal>

          <Reveal delay={2} y={24} className="h-full">
            <article className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-background p-large-spacing">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-medium bg-secondary-container text-on-secondary-container"
              >
                <PantryIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-body text-label-small uppercase text-text-muted">
                  One shared cart
                </p>
                <p className="mt-small-spacing font-display text-headline-small text-on-surface">
                  Kitchen and Pantry in one checkout.
                </p>
              </div>
              <p className="mt-auto font-body text-body-medium text-text-muted">
                Your delivery fee comes from your Lagos delivery zone. Online
                payment or cash on delivery is available for eligible
                Kitchen-only orders.
              </p>
            </article>
          </Reveal>
        </div>

        <Reveal delay={2} y={10}>
          <p className="mt-large-spacing font-body text-body-medium text-text-muted">
            Have a delivery question?{" "}
            <Link
              href="#faq"
              className="inline-flex min-h-[44px] items-center rounded-medium text-secondary underline decoration-outline underline-offset-4 transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Read the delivery FAQ
            </Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
