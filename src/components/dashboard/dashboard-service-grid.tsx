import Link from "next/link";
import type { ReactNode } from "react";
import { BowlIcon, ChevronRightIcon, PantryIcon } from "@/components/ui/icons";
import { Text } from "@/components/ui/text";
import { formatKoboAsNaira } from "@/lib/money";

export type ServicePreview = {
  name: string;
  detail: string;
  priceKobo?: number;
  imageUrl?: string;
  altText?: string;
};

type ServiceCardProps = {
  label: string;
  title: string;
  description: string;
  availability: string;
  icon: ReactNode;
  accent: "kitchen" | "pantry";
  href: string;
  preview?: ServicePreview | null;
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

function Preview({
  preview,
  label,
  accent,
  icon,
}: {
  preview?: ServicePreview | null;
  label: string;
  accent: "kitchen" | "pantry";
  icon: ReactNode;
}) {
  if (!preview) return null;

  const classes = ACCENT_CLASSES[accent];

  return (
    <div className="mt-auto flex items-center gap-base-spacing rounded-medium border border-outline-variant bg-background/70 p-base-spacing">
      {preview.imageUrl ? (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-medium bg-surface-variant">
          {/* eslint-disable-next-line @next/next/no-img-element -- Admin-supplied product image URLs are remote. */}
          <img
            src={preview.imageUrl}
            alt={preview.altText ?? ""}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-medium ${classes.fallbackTile}`}
        >
          {icon}
        </span>
      )}

      <span className="flex min-w-0 flex-1 flex-col gap-extra-small-spacing">
        <span className="font-body text-label-small uppercase text-secondary">
          {label === "Kitchen" ? "On the menu" : "From the pantry"}
        </span>
        <span className="break-words font-body text-title-small text-on-surface">
          {preview.name}
        </span>
        <span className="font-body text-body-small text-text-muted">
          {preview.detail}
          {typeof preview.priceKobo === "number"
            ? ` · ${formatKoboAsNaira(preview.priceKobo)}`
            : ""}
        </span>
      </span>
    </div>
  );
}

function ServiceCard({
  label,
  title,
  description,
  availability,
  icon,
  accent,
  href,
  preview,
}: ServiceCardProps) {
  const classes = ACCENT_CLASSES[accent];

  return (
    <Link
      href={href}
      className="group flex h-full w-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-1 transition-all hover:border-outline hover:shadow-level-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
    >
      <div className="flex items-start justify-between gap-base-spacing">
        <div className="flex min-w-0 items-center gap-base-spacing">
          <span
            aria-hidden="true"
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-medium ${classes.tile}`}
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
          className={`shrink-0 rounded-small px-small-spacing py-extra-small-spacing font-body text-label-small ${classes.badge}`}
        >
          {availability}
        </span>
      </div>

      <Text as="span" variant="body-medium" tone="muted">
        {description}
      </Text>

      <Preview
        preview={preview}
        label={label}
        accent={accent}
        icon={icon}
      />

      <span className="inline-flex items-center gap-small-spacing font-body text-label-large text-secondary transition-colors group-hover:text-on-surface">
        Open {label}
        <ChevronRightIcon className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

type DashboardServiceGridProps = {
  dishCount: number;
  productCount: number;
  kitchenPreview?: ServicePreview | null;
  pantryPreview?: ServicePreview | null;
};

export function DashboardServiceGrid({
  dishCount,
  productCount,
  kitchenPreview = null,
  pantryPreview = null,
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
        preview={kitchenPreview}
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
        preview={pantryPreview}
      />
    </div>
  );
}
