// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

export default function MarketingPage() {
  return (
    <main className="flex h-screen w-full items-center justify-center bg-background px-base-spacing py-large-spacing">
      <section className="w-full max-w-xl rounded-large border border-outline-variant bg-surface p-extra-large-spacing shadow-level-1">
        <div className="flex flex-col gap-base-spacing">
          <Heading
            as="h1"
            size="headline-small"
            className="sm:text-headline-large"
          >
            {/* PLACEHOLDER(name): product working name not yet chosen (A-26) */}
            PLACEHOLDER(name)
          </Heading>
          <div className="flex flex-col gap-small-spacing">
            <Text variant="body-large" tone="default">
              Homemade cooked food in 1 kg and 2 kg bowls, delivered in Lagos.
            </Text>
            <Text variant="body-large" tone="muted">
              A curated range of foreign and trusted local products, each
              labelled Dry or Wet.
            </Text>
          </div>
          <div className="pt-small-spacing">
            <ButtonLink href="/sign-in" variant="primary">
              Sign in
            </ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}
