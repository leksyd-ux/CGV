"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BowlIcon, PantryIcon } from "@/components/ui/icons";

export type ServicePreview = {
  id: string;
  name: string;
  href: string;
  imageUrl?: string;
  altText?: string;
  rating: 4 | 5;
};

type ServicePreviewCarouselProps = {
  items: ServicePreview[];
  kind: "kitchen" | "pantry";
};

function Stars({ rating }: { rating: 4 | 5 }) {
  return (
    <span
      className="inline-flex items-center"
      aria-label={`${rating} out of 5 stars`}
    >
      <span aria-hidden="true" className="text-label-small tracking-wide">
        <span className="text-primary opacity-80">{"★".repeat(rating)}</span>
        <span className="text-text-muted">{"☆".repeat(5 - rating)}</span>
      </span>
    </span>
  );
}

export function ServicePreviewCarousel({
  items,
  kind,
}: ServicePreviewCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const pointerStart = useRef<number | null>(null);
  const swiped = useRef(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (items.length < 2 || paused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length);
    }, 25000);
    return () => window.clearInterval(timer);
  }, [items.length, paused, reducedMotion]);

  const safeIndex = items.length > 0 ? index % items.length : 0;

  function go(direction: -1 | 1) {
    if (items.length < 2) return;
    setIndex((current) => (current + direction + items.length) % items.length);
  }

  if (items.length === 0) {
    return (
      <div className="rounded-medium border border-dashed border-outline-variant bg-background/70 px-base-spacing py-small-spacing">
        <span className="font-body text-body-small text-text-muted">
          {kind === "kitchen"
            ? "Kitchen menu publishing soon."
            : "Pantry catalog publishing soon."}
        </span>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={kind === "kitchen" ? "Kitchen menu preview" : "Pantry preview"}
      className="relative mx-auto aspect-square w-full max-w-[180px] overflow-hidden rounded-medium border border-outline-variant bg-background/70"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="flex h-full touch-pan-y select-none motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        onPointerDown={(event) => {
          pointerStart.current = event.clientX;
          swiped.current = false;
          setPaused(true);
        }}
        onPointerUp={(event) => {
          if (pointerStart.current !== null) {
            const delta = event.clientX - pointerStart.current;
            if (Math.abs(delta) > 32) {
              swiped.current = true;
              go(delta < 0 ? 1 : -1);
            }
          }
          pointerStart.current = null;
          setPaused(false);
        }}
        onPointerCancel={() => {
          pointerStart.current = null;
          setPaused(false);
        }}
      >
        {items.map((item, itemIndex) => (
          <div
            key={`${item.id}-${itemIndex}`}
            className="flex h-full w-full shrink-0 items-center justify-center px-10 py-small-spacing"
            aria-hidden={items.length > 1 && itemIndex !== safeIndex}
          >
            <Link
              href={item.href}
              onClick={(event) => {
                if (swiped.current) {
                  event.preventDefault();
                  swiped.current = false;
                }
              }}
              tabIndex={items.length > 1 && itemIndex !== safeIndex ? -1 : undefined}
              className="flex h-full w-full flex-col items-center justify-center gap-small-spacing rounded-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-medium bg-surface-variant text-text-muted">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Admin-supplied image URLs are remote.
                  <img
                    src={item.imageUrl}
                    alt={item.altText ?? item.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    draggable={false}
                  />
                ) : kind === "kitchen" ? (
                  <BowlIcon className="h-6 w-6" />
                ) : (
                  <PantryIcon className="h-6 w-6" />
                )}
              </span>
              <span className="flex min-w-0 max-w-full flex-col items-center gap-extra-small-spacing">
                <span className="line-clamp-2 text-center font-body text-title-small text-on-surface">
                  {item.name}
                </span>
                <Stars rating={item.rating} />
              </span>
            </Link>
          </div>
        ))}
      </div>

      {items.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              go(-1);
            }}
            aria-label={`Previous ${kind === "kitchen" ? "meal" : "product"}`}
            className="absolute left-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-medium text-text transition-colors hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span aria-hidden="true" className="text-title-large">
              ‹
            </span>
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              go(1);
            }}
            aria-label={`Next ${kind === "kitchen" ? "meal" : "product"}`}
            className="absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-medium text-text transition-colors hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span aria-hidden="true" className="text-title-large">
              ›
            </span>
          </button>
        </>
      ) : null}
    </div>
  );
}
