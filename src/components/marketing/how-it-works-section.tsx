import { AuthTrigger } from "@/components/auth/auth-trigger";
import { Reveal } from "@/components/reactbits/reveal";
import { buttonClasses } from "@/components/ui/button";
import { MARKETING_CTA } from "@/config/site";

const STEPS = [
  {
    id: "01",
    label: "Create your account",
    detail:
      "Sign up with email and password, then verify a +234 number when you place an order.",
  },
  {
    id: "02",
    label: "Build one household order",
    detail:
      "Choose Kitchen bowls and Pantry staples in one cart, each with the right delivery window.",
  },
  {
    id: "03",
    label: "Pay once and track delivery",
    detail:
      "Pay securely online (or cash on delivery for eligible Kitchen orders) and follow your order to the door.",
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-y border-outline-variant bg-surface"
    >
      <div className="mx-auto w-full max-w-6xl px-base-spacing py-very-large-spacing sm:px-extra-large-spacing">
        <Reveal>
          <div className="max-w-2xl">
            <p className="font-body text-label-small uppercase text-secondary">
              How it works
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-small-spacing font-display text-headline-large text-on-surface sm:text-display-small"
            >
              Built for combined household orders.
            </h2>
          </div>
        </Reveal>

        <ol className="mt-very-large-spacing grid gap-base-spacing md:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal
              key={step.id}
              delay={index as 0 | 1 | 2}
              y={24}
              className="h-full"
            >
              <li className="h-full rounded-large border border-outline-variant bg-background p-large-spacing transition-shadow duration-200 hover:shadow-level-1 motion-reduce:transition-none">
                <p className="font-display text-title-large text-secondary">
                  {step.id}
                </p>
                <h3 className="mt-small-spacing font-body text-title-medium text-on-surface">
                  {step.label}
                </h3>
                <p className="mt-small-spacing font-body text-body-medium text-text-muted">
                  {step.detail}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>

        <Reveal delay={2} y={16}>
          <div className="mt-very-large-spacing flex flex-wrap items-center gap-base-spacing rounded-large border border-outline-variant bg-background p-large-spacing">
            <div className="min-w-0 flex-1">
              <p className="font-display text-headline-small text-on-surface">
                Ready when the menu opens.
              </p>
              <p className="mt-extra-small-spacing font-body text-body-medium text-text-muted">
                Create your account now so ordering is one step when you’re
                ready.
              </p>
            </div>
            <div className="flex flex-wrap gap-small-spacing">
              <AuthTrigger mode="sign-up" className={buttonClasses("primary")}>
                {MARKETING_CTA.primary.label}
              </AuthTrigger>
              <AuthTrigger
                mode="sign-in"
                className={buttonClasses("secondary")}
              >
                {MARKETING_CTA.secondary.label}
              </AuthTrigger>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
