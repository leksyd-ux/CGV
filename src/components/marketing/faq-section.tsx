import { AuthTrigger } from "@/components/auth/auth-trigger";
import { Reveal } from "@/components/reactbits/reveal";
import { buttonClasses } from "@/components/ui/button";
import { MARKETING_CTA } from "@/config/site";
import {
  COD_CAP_KOBO,
  FREE_DELIVERY_THRESHOLD_KOBO,
} from "@/config/pricing";
import { formatKoboAsNaira } from "@/lib/money";

const FAQ_ITEMS = [
  {
    question: "When do you deliver?",
    answer:
      "Orders placed Monday to Wednesday before 12:00 deliver on Thursday. Orders placed Wednesday after 12:00 to Friday before 12:00 deliver on Saturday. Orders placed Friday after 12:00 to Sunday deliver on Monday. All times are Lagos time. You choose an open two-hour window at checkout.",
  },
  {
    question: "What is the difference between Kitchen and Pantry?",
    answer:
      "Kitchen is for homemade cooked bowls in the portion sizes the kitchen posts. Pantry is for dry packaged goods. Both share one cart and one checkout, while each item is routed to the right service behind the scenes.",
  },
  {
    question: "How are delivery fees calculated?",
    answer: `Delivery fees come from your Lagos delivery zone and are shown before you pay. Free delivery applies above ${formatKoboAsNaira(FREE_DELIVERY_THRESHOLD_KOBO)} combined order value.`,
  },
  {
    question: "Can I pay cash on delivery?",
    answer: `Yes, for orders made up only of Kitchen items and up to ${formatKoboAsNaira(COD_CAP_KOBO)}. Pantry orders are paid online. Cash on delivery orders are reviewed by the K&P team before they are confirmed.`,
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "Online payments are handled by Flutterwave and include card, bank transfer, USSD and linked bank account. Cash on delivery is available for eligible Kitchen-only orders.",
  },
  {
    question: "Why do I need to verify my phone number?",
    answer:
      "A verified +234 phone number is required before you complete a purchase so the K&P team can reach you about your order and delivery.",
  },
  {
    question: "Can I mix Kitchen and Pantry in one order?",
    answer:
      "Yes. Add cooked bowls and dry pantry products to the same cart and check out once. Payment is taken once for the whole order.",
  },
  {
    question: "Where do you deliver?",
    answer:
      "K&P currently delivers within active Lagos delivery zones. Your saved address determines availability and the delivery fee shown at checkout.",
  },
  {
    question: "Are there minimum orders?",
    answer:
      "Where a Kitchen or Pantry minimum applies, it is shown before you pay. You will see the remaining amount needed at checkout.",
  },
] as const;

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto w-full max-w-6xl px-base-spacing py-very-large-spacing sm:px-extra-large-spacing"
    >
      <Reveal>
        <div className="max-w-2xl">
          <p className="font-body text-label-small uppercase text-secondary">
            Answers, fast
          </p>
          <h2
            id="faq-heading"
            className="mt-small-spacing text-balance font-display text-headline-large text-on-background sm:text-display-small"
          >
            Questions before your first order.
          </h2>
          <p className="mt-base-spacing font-body text-body-large text-text-muted">
            The practical details about delivery days, shared carts, payments
            and Lagos coverage.
          </p>
        </div>
      </Reveal>

      <div className="mt-very-large-spacing flex max-w-3xl flex-col gap-small-spacing">
        {FAQ_ITEMS.map((item) => (
          <details
            key={item.question}
            className="group rounded-large border border-outline-variant bg-surface px-large-spacing py-base-spacing open:shadow-level-1"
          >
            <summary className="faq-summary flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-base-spacing font-body text-title-medium text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
              <span>{item.question}</span>
              <span
                aria-hidden="true"
                className="faq-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-container font-body text-title-medium text-on-primary-container transition-transform duration-200"
              >
                +
              </span>
            </summary>
            <p className="mt-base-spacing max-w-2xl font-body text-body-medium text-text-muted">
              {item.answer}
            </p>
          </details>
        ))}
      </div>

      <Reveal delay={1} y={10}>
        <div className="mt-large-spacing flex flex-wrap items-center gap-base-spacing">
          <p className="font-body text-body-medium text-text-muted">
            Ready to build your first household order?
          </p>
          <AuthTrigger mode="sign-up" className={buttonClasses("primary")}>
            {MARKETING_CTA.primary.label}
          </AuthTrigger>
        </div>
      </Reveal>
    </section>
  );
}
