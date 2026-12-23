import Link from "next/link";
import type { ReactNode } from "react";
import { BowlIcon, ChevronRightIcon, PantryIcon } from "@/components/ui/icons";
import {
  ServicePreviewCarousel,
  type ServicePreview,
} from "@/components/dashboard/service-preview-carousel";
import { Text } from "@/components/ui/text";

type ServiceCardProps = {
  label: string;
  title: string;
  description: string;
  availability: string;
  icon: ReactNode;
  accent: "kitchen" | "pantry";
  href: string;
  previews?: ServicePreview[];
};

const ACCENT_CLASSES = {
  kitchen: {
    tile: "bg-primary-container text-on-primary-container",
    fallbackTile: "bg-primary-container text-on-primary-container",
    badge: "bg-primary-container text-on-primary-container",
  },
  pantry: {
    tile: "bg-secondary-container text-on-secondary-container",
    fallbackTile: "bg-secondary-container text-on-secondary-container",
    badge: "bg-secondary-container text-on-secondary-container",
  },
} as const;

function ServiceCard({
  label,
  title,
  description,
  availability,
  icon,
  accent,
  href,
  previews = [],
}: ServiceCardProps) {
  const classes = ACCENT_CLASSES[accent];

  return (
    <article className="group flex h-full w-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-1 transition-all hover:border-outline hover:shadow-level-2 motion-reduce:transition-none">
      <div className="flex items-start justify-between gap-base-spacing">
        <div className="flex min-w-0 items-center gap-base-spacing">
          <span
            aria-hidden="true"
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-large ${classes.tile}`}
          >
            {icon}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-body text-label-small uppercase text-text-muted">
              {label}
            </span>
            <span className="mt-extra-small-spacing break-words font-display text-headline-small text-on-surface">
              {title}
            </span>
          </span>
        </div>
        <span
          className={`shrink-0 rounded-full px-medium-spacing py-extra-small-spacing font-body text-label-small ${classes.badge}`}
        >
          {availability}
        </span>
      </div>

      <Text as="span" variant="body-medium" tone="muted">
        {description}
      </Text>

      <ServicePreviewCarousel items={previews} kind={accent} />

      <Link
        href={href}
        className="mt-auto inline-flex items-center justify-between border-t border-outline-variant pt-base-spacing font-body text-label-large text-secondary transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <span>Open {label}</span>
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-variant text-text transition-colors group-hover:bg-primary group-hover:text-on-primary">
          <ChevronRightIcon className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
        </span>
      </Link>
    </article>
  );
}

type DashboardServiceGridProps = {
  dishCount: number;
  productCount: number;
  kitchenPreviews?: ServicePreview[];
  pantryPreviews?: ServicePreview[];
};

export function DashboardServiceGrid({
  dishCount,
  productCount,
  kitchenPreviews = [],
  pantryPreviews = [],
}: DashboardServiceGridProps) {
  return (
    <div className="grid w-full gap-base-spacing md:grid-cols-2">
      <ServiceCard
        label="Kitchen"
        title="Bulk meals by the bowl"
        description="Fresh homemade meals for the week or month, in the bowl sizes the kitchen posts."
        availability={
          dishCount > 0
            ? `${dishCount} ${dishCount === 1 ? "meal" : "meals"}`
            : "Menu soon"
        }
        icon={<BowlIcon className="h-6 w-6" />}
        accent="kitchen"
        href="/kitchen"
        previews={kitchenPreviews}
      />
      <ServiceCard
        label="Pantry"
        title="Snacks and essentials"
        description="Imported favourites and trusted local products, ready to add to your order."
        availability={
          productCount > 0
            ? `${productCount} ${productCount === 1 ? "product" : "products"}`
            : "Catalog soon"
        }
        icon={<PantryIcon className="h-6 w-6" />}
        accent="pantry"
        href="/pantry"
        previews={pantryPreviews}
      />
    </div>
  );
}
