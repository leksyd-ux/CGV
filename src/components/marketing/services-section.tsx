import { AuthTrigger } from "@/components/auth/auth-trigger";
import { Reveal } from "@/components/reactbits/reveal";

const KITCHEN_SPECS = [
  { label: "Portions", detail: "Bowl sizes posted by the kitchen" },
  { label: "Delivery", detail: "In-house riders in fixed windows" },
  { label: "Labels", detail: "Verified dietary and allergen tags" },
  { label: "Payment", detail: "Online checkout or cash on delivery" },
];

const PANTRY_CLASSIFICATION = {
  badge: "Dry",
  title: "Raw packaged goods",
  detail: "Delivered in Pantry sub-orders with zone-based delivery scheduling.",
};

export function ServicesSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="mx-auto w-full max-w-6xl px-base-spacing py-very-large-spacing sm:px-extra-large-spacing"
    >
      <Reveal>
        <div className="max-w-2xl">
          <p className="font-body text-label-small uppercase text-secondary">
            About K&P
          </p>
          <h2
            id="about-heading"
            className="mt-small-spacing text-balance font-display text-headline-large text-on-background sm:text-display-small"
          >
            Two household services. One trusted order.
          </h2>
          <p className="mt-base-spacing font-body text-body-large text-text-muted">
            K&P brings cooked meals and curated pantry staples together for
            Lagos households, with clear labels, fixed delivery windows, and a
            single checkout.
          </p>
        </div>
      </Reveal>

      <div className="mt-very-large-spacing grid gap-very-large-spacing lg:grid-cols-2">
        <Reveal delay={0} y={24} className="h-full">
          <article className="h-full rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-1 transition-shadow duration-200 hover:shadow-level-2 motion-reduce:transition-none">
            <p className="font-body text-label-small uppercase text-secondary">
              01 · Kitchen
            </p>
            <h3 className="mt-small-spacing font-display text-headline-medium text-on-surface">
              Homemade meals, portioned clearly.
            </h3>
            <p className="mt-base-spacing font-body text-body-medium text-text-muted">
              Choose the bowl size posted by the kitchen, see verified dietary
              and allergen labels, and pick an open delivery slot.
            </p>
            <dl className="mt-base-spacing divide-y divide-outline-variant">
              {KITCHEN_SPECS.map((spec) => (
                <div
                  key={spec.label}
                  className="flex flex-col gap-extra-small-spacing py-medium-spacing sm:flex-row sm:items-center sm:justify-between"
                >
                  <dt className="font-body text-title-small text-on-surface">
                    {spec.label}
                  </dt>
                  <dd className="font-body text-body-medium text-text-muted">
                    {spec.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        </Reveal>

        <Reveal delay={1} y={24} className="h-full">
          <article className="h-full rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-1 transition-shadow duration-200 hover:shadow-level-2 motion-reduce:transition-none">
            <p className="font-body text-label-small uppercase text-secondary">
              02 · Pantry
            </p>
            <h3 className="mt-small-spacing font-display text-headline-medium text-on-surface">
              Foreign &amp; local goods, clearly labelled.
            </h3>
            <p className="mt-base-spacing font-body text-body-medium text-text-muted">
              Every packaged item is verified and classified before publishing,
              so Pantry staples route through the right delivery path.
            </p>
            <div className="mt-base-spacing border-t border-outline-variant pt-base-spacing">
              <span className="inline-block rounded-small bg-secondary-container px-medium-spacing py-extra-small-spacing font-body text-label-small uppercase text-on-secondary-container">
                {PANTRY_CLASSIFICATION.badge}
              </span>
              <p className="mt-medium-spacing font-body text-title-medium text-on-surface">
                {PANTRY_CLASSIFICATION.title}
              </p>
              <p className="mt-extra-small-spacing text-pretty font-body text-body-medium text-text-muted">
                {PANTRY_CLASSIFICATION.detail}
              </p>
            </div>
          </article>
        </Reveal>
      </div>

      <Reveal delay={2} y={10}>
        <div className="mt-large-spacing">
          <AuthTrigger
            mode="sign-up"
            className="inline-flex min-h-[44px] items-center font-body text-label-large text-secondary underline decoration-outline underline-offset-4 transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Open your account &rarr;
          </AuthTrigger>
        </div>
      </Reveal>
    </section>
  );
}
