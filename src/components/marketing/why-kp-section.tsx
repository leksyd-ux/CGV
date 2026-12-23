import { Reveal } from "@/components/reactbits/reveal";
import {
  BankIcon,
  BowlIcon,
  CashIcon,
  CheckIcon,
  PinIcon,
} from "@/components/ui/icons";

const REASONS = [
  {
    title: "Delivered to your Lagos address",
    detail:
      "Choose your delivery zone and Local Government Area at checkout. Your address is saved for next time.",
    icon: <PinIcon className="h-5 w-5" />,
  },
  {
    title: "One clear delivery fee",
    detail:
      "Your fee comes from your delivery zone and is shown before you pay.",
    icon: <BankIcon className="h-5 w-5" />,
  },
  {
    title: "One cart for both services",
    detail:
      "Add cooked bowls from the Kitchen and dry staples from the Pantry to the same cart and check out once.",
    icon: <BowlIcon className="h-5 w-5" />,
  },
  {
    title: "Labels checked before publishing",
    detail:
      "Dietary and allergen tags are reviewed before an item is shown to customers.",
    icon: <CheckIcon className="h-5 w-5" />,
  },
  {
    title: "Pay online or choose cash on delivery",
    detail:
      "Use card, bank transfer, USSD or bank account online. Cash on delivery is available for eligible Kitchen-only orders.",
    icon: <CashIcon className="h-5 w-5" />,
  },
  {
    title: "Built for Lagos households",
    detail:
      "Delivery zones, fees and windows are managed for Lagos by the K&P team.",
    icon: <PinIcon className="h-5 w-5" />,
  },
] as const;

export function WhyKpSection() {
  return (
    <section
      id="why"
      aria-labelledby="why-heading"
      className="mx-auto w-full max-w-6xl px-base-spacing py-very-large-spacing sm:px-extra-large-spacing"
    >
      <Reveal>
        <div className="max-w-2xl">
          <p className="font-body text-label-small uppercase text-secondary">
            Why K&amp;P
          </p>
          <h2
            id="why-heading"
            className="mt-small-spacing text-balance font-display text-headline-large text-on-background sm:text-display-small"
          >
            Built for the way your household eats.
          </h2>
          <p className="mt-base-spacing font-body text-body-large text-text-muted">
            A cooked meal and the pantry staples beside it should not need two
            accounts, two carts or two delivery arrangements.
          </p>
        </div>
      </Reveal>

      <div className="mt-very-large-spacing grid gap-base-spacing md:grid-cols-2 lg:grid-cols-3">
        {REASONS.map((reason, index) => (
          <Reveal
            key={reason.title}
            delay={(index % 3) as 0 | 1 | 2}
            y={24}
            className="h-full"
          >
            <article className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing transition-shadow duration-200 hover:shadow-level-2 motion-reduce:transition-none">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-medium bg-primary-container text-on-primary-container"
              >
                {reason.icon}
              </span>
              <div>
                <h3 className="font-body text-title-medium text-on-surface">
                  {reason.title}
                </h3>
                <p className="mt-small-spacing font-body text-body-medium text-text-muted">
                  {reason.detail}
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
