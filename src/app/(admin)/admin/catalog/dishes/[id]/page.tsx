import { notFound } from "next/navigation";
import { DishForm } from "@/components/admin/dish-form";
import { TagReview } from "@/components/admin/catalog/tag-review";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { getAdminDish } from "@/features/admin/service";
import { listPendingTagsForItem } from "@/server/db/admin-catalog-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit dish" };

export default async function EditDishPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [dish, pendingTags] = await Promise.all([
    getAdminDish(id),
    listPendingTagsForItem({ dishId: id }),
  ]);
  if (!dish) {
    notFound();
  }

  return (
    <>
      <BackLink href="/admin/catalog" label="Back to catalog" />
      <Heading as="h1" size="headline-medium">
        Edit dish
      </Heading>
      <Card>
        <div className="flex flex-col gap-small-spacing">
          <Heading as="h2" size="title-large">
            K&amp;P Assistant tag suggestions (advisory)
          </Heading>
          <Text variant="body-small" tone="muted">
            Only approved tags are shown to customers. Approve or reject suggestions.
          </Text>
          <TagReview tags={pendingTags} />
        </div>
      </Card>
      <DishForm dish={dish} />
    </>
  );
}
