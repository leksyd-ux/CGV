import { ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getAdminCatalog } from "@/features/admin/service";
import { canManageAdmin, canManageOperations } from "@/server/auth/roles";
import { requireCatalogStaffSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const user = await requireCatalogStaffSession();
  const catalog = await getAdminCatalog();
  const publishedDishes = catalog.dishes.filter(
    (dish) => dish.isPublished,
  ).length;
  const publishedProducts = catalog.products.filter(
    (product) => product.isPublished,
  ).length;
  const canOperations = canManageOperations(user.role);
  const canAdmin = canManageAdmin(user.role);

  return (
    <>
      <div className="flex flex-col gap-small-spacing">
        <Heading as="h1" size="headline-medium">
          Operations overview
        </Heading>
        <PrimaryIntro />
      </div>

      <div className="grid gap-base-spacing sm:grid-cols-2">
        <section className="flex flex-col gap-medium-spacing rounded-large border border-outline-variant bg-surface p-large-spacing">
          <div>
            <p className="font-body text-label-large text-text-muted">Dishes</p>
            <p className="font-display text-headline-medium text-text">
              {catalog.dishes.length}
            </p>
            <p className="font-body text-body-small text-text-muted">
              {publishedDishes} published
            </p>
          </div>
          <div className="flex flex-wrap gap-small-spacing">
            <ButtonLink href="/admin/catalog/dishes/new">New dish</ButtonLink>
            <ButtonLink href="/admin/catalog" variant="secondary">
              Manage dishes
            </ButtonLink>
          </div>
        </section>

        <section className="flex flex-col gap-medium-spacing rounded-large border border-outline-variant bg-surface p-large-spacing">
          <div>
            <p className="font-body text-label-large text-text-muted">
              Pantry products
            </p>
            <p className="font-display text-headline-medium text-text">
              {catalog.products.length}
            </p>
            <p className="font-body text-body-small text-text-muted">
              {publishedProducts} published
            </p>
          </div>
          <div className="flex flex-wrap gap-small-spacing">
            <ButtonLink href="/admin/catalog/products/new">
              New product
            </ButtonLink>
            <ButtonLink href="/admin/catalog" variant="secondary">
              Manage products
            </ButtonLink>
          </div>
        </section>
      </div>

      {canOperations || canAdmin ? (
        <section className="flex flex-col gap-base-spacing">
          <Heading as="h2" size="title-large">
            Operations
          </Heading>
          <div className="grid gap-base-spacing sm:grid-cols-2">
            {canOperations ? (
              <>
                <OpsCard
                  title="Delivery"
                  body="Zones, fees, and per-date capacity."
                  href="/admin/delivery"
                  action="Manage delivery"
                />
                <OpsCard
                  title="Orders"
                  body="All orders, filters, and COD acceptance."
                  href="/admin/orders"
                  action="View orders"
                />
              </>
            ) : null}
            {canAdmin ? (
              <>
                <OpsCard
                  title="Complaints"
                  body="Review customer refund claims and decisions."
                  href="/admin/complaints"
                  action="Open complaints"
                />
                <OpsCard
                  title="Incidents"
                  body="Food safety incidents, admin only."
                  href="/admin/incidents"
                  action="Record incident"
                />
              </>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  );
}

function PrimaryIntro() {
  return (
    <p className="max-w-2xl font-body text-body-medium text-text-muted">
      Current Grace Ventures staff manage the catalog, delivery schedule, and
      orders here. Saving an item queues tags for review and never waits on the
      AI.
    </p>
  );
}

function OpsCard({
  title,
  body,
  href,
  action,
}: {
  title: string;
  body: string;
  href: string;
  action: string;
}) {
  return (
    <section className="flex flex-col gap-medium-spacing rounded-large border border-outline-variant bg-surface p-large-spacing">
      <div className="flex flex-col gap-extra-small-spacing">
        <p className="font-body text-label-large text-text">{title}</p>
        <Text variant="body-small" tone="muted">
          {body}
        </Text>
      </div>
      <div>
        <ButtonLink href={href} variant="secondary">
          {action}
        </ButtonLink>
      </div>
    </section>
  );
}
