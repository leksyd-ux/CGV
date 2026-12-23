import Link from "next/link";
import { BackLink } from "@/components/ui/back-link";
import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { getAdminCatalog } from "@/features/admin/service";
import { formatKoboAsNaira } from "@/lib/money";

export const dynamic = "force-dynamic";

function StatusPill({ published }: { published: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-small-spacing py-extra-small-spacing font-body text-label-small ${
        published
          ? "bg-success-container text-success"
          : "bg-surface-variant text-text-muted"
      }`}
    >
      {published ? "Published" : "Draft"}
    </span>
  );
}

export default async function AdminCatalogPage() {
  const { dishes, products } = await getAdminCatalog();

  return (
    <>
      <BackLink href="/admin" label="Back to overview" />
      <div className="flex flex-wrap items-end justify-between gap-small-spacing">
        <div className="flex flex-col gap-small-spacing">
          <Heading as="h1" size="headline-medium">
            Catalog
          </Heading>
          <p className="font-body text-body-medium text-text-muted">
            Portions and prices are set here. Customers only see published
            items.
          </p>
        </div>
        <div className="flex flex-wrap gap-small-spacing">
          <ButtonLink href="/admin/catalog/dishes/new">New dish</ButtonLink>
          <ButtonLink href="/admin/catalog/products/new" variant="secondary">
            New product
          </ButtonLink>
        </div>
      </div>

      <section className="flex flex-col gap-base-spacing">
        <Heading as="h2" size="title-large">
          Dishes
        </Heading>
        {dishes.length === 0 ? (
          <p className="rounded-large border border-outline-variant bg-surface p-large-spacing font-body text-body-medium text-text-muted">
            No dishes yet. Create the first dish to start the Kitchen menu.
          </p>
        ) : (
          <ul className="flex flex-col gap-small-spacing">
            {dishes.map((dish) => (
              <li
                key={dish.id}
                className="flex flex-col gap-medium-spacing rounded-large border border-outline-variant bg-surface p-base-spacing sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex flex-col gap-extra-small-spacing">
                  <div className="flex flex-wrap items-center gap-small-spacing">
                    <Link
                      href={`/admin/catalog/dishes/${dish.id}`}
                      className="font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                    >
                      {dish.name}
                    </Link>
                    <StatusPill published={dish.isPublished} />
                    {dish.isSoldOut ? (
                      <span className="rounded-full bg-error-container px-small-spacing py-extra-small-spacing font-body text-label-small text-on-error-container">
                        Sold out
                      </span>
                    ) : null}
                  </div>
                  <p className="font-body text-body-small text-text-muted">
                    {dish.description}
                  </p>
                  <p className="font-body text-body-small text-text">
                    {dish.portions
                      .filter((portion) => portion.isActive)
                      .map(
                        (portion) =>
                          `${portion.label} — ${formatKoboAsNaira(portion.priceKobo)}`,
                      )
                      .join(" · ")}
                  </p>
                </div>
                <Link
                  href={`/admin/catalog/dishes/${dish.id}`}
                  className="inline-flex min-h-[44px] items-center font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  Edit dish
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-base-spacing">
        <Heading as="h2" size="title-large">
          Pantry products
        </Heading>
        {products.length === 0 ? (
          <p className="rounded-large border border-outline-variant bg-surface p-large-spacing font-body text-body-medium text-text-muted">
            No products yet. Add packaged goods for the Pantry.
          </p>
        ) : (
          <ul className="flex flex-col gap-small-spacing">
            {products.map((product) => (
              <li
                key={product.id}
                className="flex flex-col gap-medium-spacing rounded-large border border-outline-variant bg-surface p-base-spacing sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex flex-col gap-extra-small-spacing">
                  <div className="flex flex-wrap items-center gap-small-spacing">
                    <Link
                      href={`/admin/catalog/products/${product.id}`}
                      className="font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                    >
                      {product.name}
                    </Link>
                    <StatusPill published={product.isPublished} />
                    <span className="rounded-full bg-surface-variant px-small-spacing py-extra-small-spacing font-body text-label-small text-text-muted">
                      {product.productType} · {product.categoryName}
                    </span>
                  </div>
                  <p className="font-body text-body-small text-text-muted">
                    {product.brand} · {product.sizeLabel} ·{" "}
                    {formatKoboAsNaira(product.priceKobo)}
                  </p>
                  <p className="font-body text-body-small text-text">
                    Stock {product.stockQuantity} · Low at{" "}
                    {product.lowStockThreshold}
                  </p>
                </div>
                <Link
                  href={`/admin/catalog/products/${product.id}`}
                  className="inline-flex min-h-[44px] items-center font-body text-label-large text-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  Edit product
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
