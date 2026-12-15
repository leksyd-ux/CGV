import { BowlIcon, PantryIcon } from "@/components/ui/icons";
import type { KitchenDish, PantryProduct } from "@/features/catalog/types";
import { formatKoboAsNaira } from "@/lib/money";

type MenuPreviewProps = {
  dishes: KitchenDish[];
  products: PantryProduct[];
};

function PreviewTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;

  return (
    <ul className="mt-small-spacing flex flex-wrap gap-extra-small-spacing">
      {tags.slice(0, 2).map((tag) => (
        <li
          key={tag}
          className="rounded-small bg-secondary-container px-small-spacing py-extra-small-spacing font-body text-label-small capitalize text-on-secondary-container"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}

export function MenuPreview({ dishes, products }: MenuPreviewProps) {
  const featuredDish =
    dishes.find((dish) => dish.portions.length > 0) ??
    (dishes.length > 0 ? dishes[0] : null);
  const featuredPortion = featuredDish?.portions[0] ?? null;
  const featuredProduct = products[0] ?? null;

  return (
    <aside
      aria-label="K&P menu preview"
      className="rounded-large border border-outline-variant bg-surface p-large-spacing shadow-level-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-small-spacing border-b border-outline-variant pb-medium-spacing">
        <span className="font-body text-label-small uppercase text-text-muted">
          Inside K&amp;P
        </span>
        <span className="rounded-small bg-primary-container px-medium-spacing py-extra-small-spacing font-body text-label-small text-on-primary-container">
          Two services · One checkout
        </span>
      </div>

      <div className="mt-base-spacing flex flex-col gap-base-spacing">
        <section aria-label="Kitchen preview">
          <div className="flex items-center justify-between gap-small-spacing">
            <p className="font-body text-label-small uppercase text-secondary">
              01 · Kitchen
            </p>
            <span className="font-body text-label-small text-text-muted">
              {dishes.length} {dishes.length === 1 ? "meal" : "meals"}
            </span>
          </div>

          {featuredDish ? (
            <div className="mt-small-spacing rounded-medium border border-outline-variant bg-background p-base-spacing">
              <div className="flex items-start gap-base-spacing">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-medium bg-primary-container text-on-primary-container">
                  {featuredDish.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Admin-supplied dish image URLs are remote.
                    <img
                      src={featuredDish.imageUrl}
                      alt={featuredDish.altText ?? featuredDish.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <BowlIcon className="h-5 w-5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-display text-title-large text-on-surface">
                    {featuredDish.name}
                  </p>
                  {featuredPortion ? (
                    <p className="mt-extra-small-spacing font-body text-body-small text-text-muted">
                      {featuredPortion.label} ·{" "}
                      {formatKoboAsNaira(featuredPortion.priceKobo)}
                    </p>
                  ) : null}
                  <PreviewTags tags={featuredDish.tags} />
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-small-spacing rounded-medium border border-dashed border-outline-variant bg-background p-base-spacing font-body text-body-small text-text-muted">
              The kitchen menu is being prepared.
            </p>
          )}
        </section>

        <section aria-label="Pantry preview">
          <div className="flex items-center justify-between gap-small-spacing">
            <p className="font-body text-label-small uppercase text-secondary">
              02 · Pantry
            </p>
            <span className="font-body text-label-small text-text-muted">
              {products.length} {products.length === 1 ? "product" : "products"}
            </span>
          </div>

          {featuredProduct ? (
            <div className="mt-small-spacing rounded-medium border border-outline-variant bg-background p-base-spacing">
              <div className="flex items-center gap-base-spacing">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-medium bg-surface-variant text-text-muted">
                  {featuredProduct.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Admin-supplied product image URLs are remote.
                    <img
                      src={featuredProduct.imageUrl}
                      alt={featuredProduct.altText}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <PantryIcon className="h-5 w-5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-body text-label-small uppercase text-text-muted">
                    {featuredProduct.brand}
                  </p>
                  <p className="break-words font-display text-title-large text-on-surface">
                    {featuredProduct.name}
                  </p>
                  <p className="mt-extra-small-spacing font-body text-body-small text-text-muted">
                    {featuredProduct.sizeLabel} ·{" "}
                    {formatKoboAsNaira(featuredProduct.priceKobo)}
                  </p>
                  <PreviewTags tags={featuredProduct.tags} />
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-small-spacing rounded-medium border border-dashed border-outline-variant bg-background p-base-spacing font-body text-body-small text-text-muted">
              The pantry catalog is being prepared.
            </p>
          )}
        </section>
      </div>

      <p className="mt-base-spacing border-t border-outline-variant pt-base-spacing font-body text-body-small text-text-muted">
        Shown from the current published menu.
      </p>
    </aside>
  );
}
