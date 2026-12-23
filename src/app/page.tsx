import type { Metadata } from "next";
import nextDynamic from "next/dynamic";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { DeliveryPlanSection } from "@/components/marketing/delivery-plan-section";
import { FaqSection } from "@/components/marketing/faq-section";
import { HeroSection } from "@/components/marketing/hero-section";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { WhyKpSection } from "@/components/marketing/why-kp-section";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/config/site";
import { getKitchenMenu, getPantryCatalog } from "@/features/catalog/service";
import type { KitchenDish, PantryProduct } from "@/features/catalog/types";
import { logger } from "@/server/logger";

const ServicesSection = nextDynamic(() =>
  import("@/components/marketing/services-section").then(
    (mod) => mod.ServicesSection,
  ),
);

const HowItWorksSection = nextDynamic(() =>
  import("@/components/marketing/how-it-works-section").then(
    (mod) => mod.HowItWorksSection,
  ),
);

export const revalidate = 900;

export const metadata: Metadata = {
  title: `${SITE_NAME} | ${SITE_TAGLINE}`,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: "/",
    type: "website",
  },
  twitter: {
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
};

export const dynamic = "force-dynamic";

export default async function MarketingPage() {
  let dishes: KitchenDish[] = [];
  let products: PantryProduct[] = [];

  try {
    [dishes, products] = await Promise.all([
      getKitchenMenu(),
      getPantryCatalog(),
    ]);
  } catch (err) {
    logger.error("marketing.preview_failed", {
      reason: err instanceof Error ? err.message : "unknown",
    });
  }

  return (
    <main className="min-h-screen bg-background text-on-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-base-spacing focus:top-base-spacing focus:z-50 focus:rounded-medium focus:bg-surface focus:px-base-spacing focus:py-small-spacing focus:font-body focus:text-label-large focus:text-on-surface focus:shadow-level-2 focus:outline-none focus:ring-2 focus:ring-focus"
      >
        Skip to content
      </a>

      <SiteHeader />

      <div id="main-content">
        <HeroSection dishes={dishes} products={products} />
        <ServicesSection />
        <HowItWorksSection />
        <DeliveryPlanSection />
        <WhyKpSection />
        <FaqSection />
      </div>
      <SiteFooter />

      <AuthDialog />
    </main>
  );
}
