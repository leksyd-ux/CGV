import { AuthTrigger } from "@/components/auth/auth-trigger";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { MenuPreview } from "@/components/marketing/menu-preview";
import { BlurText } from "@/components/reactbits/blur-text";
import { Reveal } from "@/components/reactbits/reveal";
import { MARKETING_CTA } from "@/config/site";
import type { KitchenDish, PantryProduct } from "@/features/catalog/types";

export function HeroSection({
  dishes,
  products,
}: {
  dishes: KitchenDish[];
  products: PantryProduct[];
}) {
  return (
    <section className="border-b border-outline-variant">
      <div className="mx-auto grid w-full max-w-6xl gap-very-large-spacing px-base-spacing py-very-large-spacing sm:px-extra-large-spacing lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
        <div className="flex flex-col">
          <h1 className="text-balance font-display text-display-small text-on-background sm:text-display-medium lg:text-display-large">
            <BlurText text="Cooked bowls." className="block" />
            <span className="block text-secondary">
              <BlurText text="Curated pantry." delayMs={120} />
            </span>
          </h1>

          <Reveal delay={1} y={10}>
            <p className="mt-large-spacing max-w-xl text-pretty font-body text-body-large text-text-muted">
              Homemade cooked meals alongside foreign and trusted local packaged
              goods—ordered together, delivered on scheduled delivery days.
            </p>
          </Reveal>

          <Reveal delay={2} y={10}>
            <div className="mt-very-large-spacing flex flex-wrap items-center gap-base-spacing">
              <AuthTrigger mode="sign-up" className={buttonClasses("primary")}>
                {MARKETING_CTA.primary.label}
              </AuthTrigger>
              <ButtonLink href="#how-it-works" variant="secondary">
                How it works
              </ButtonLink>
            </div>
          </Reveal>
        </div>

        <Reveal delay={1} y={24} className="h-full">
          <MenuPreview dishes={dishes} products={products} />
        </Reveal>
      </div>
    </section>
  );
}
