import Link from "next/link";
import { CheckIcon, PantryIcon, PinIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/reactbits/reveal";

const DELIVERY_POINTS = [
  {
    title: "Choose your delivery address",
    detail:
      "Pick your zone and Local Government Area at checkout. Your address is saved for next time.",
    icon: <PinIcon className="h-5 w-5" />,
  },
  {
    title: "One clear delivery fee",
    detail:
      "Your delivery fee comes from your zone and is shown before you pay.",
    icon: <CheckIcon className="h-5 w-5" />,
  },
  {
    title: "One shared checkout",
    detail:
      "Kitchen bowls and Pantry staples in one cart. Pay online, or choose cash on delivery for eligible Kitchen-only orders.",
    icon: <PantryIcon className="h-5 w-5" />,
  },
] as const;

export function DeliveryPlanSection() {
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
              Delivery, kept simple
            </p>
            <h2
              id="delivery-heading"
              className="mt-small-spacing text-balance font-display text-headline-large text-on-background sm:text-display-small"
            >
              Delivered to your address. One fee, shown up front.
            </h2>
            <p className="mt-base-spacing font-body text-body-large text-text-muted">
              Choose your address, see the fee for your zone, and place your
              order.
            </p>
          </div>
        </Reveal>

        <div className="mt-very-large-spacing grid gap-base-spacing lg:grid-cols-3">
          {DELIVERY_POINTS.map((point, index) => (
            <Reveal
              key={point.title}
              delay={index as 0 | 1 | 2}
              y={24}
              className="h-full"
            >
              <article className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-background p-large-spacing">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-medium bg-primary-container text-on-primary-container"
                >
                  {point.icon}
                </span>
                <div>
                  <h3 className="font-body text-title-medium text-on-surface">
                    {point.title}
                  </h3>
                  <p className="mt-small-spacing font-body text-body-medium text-text-muted">
                    {point.detail}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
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
