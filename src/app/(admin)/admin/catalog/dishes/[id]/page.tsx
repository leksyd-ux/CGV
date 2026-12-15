import { notFound } from "next/navigation";
import { DishForm } from "@/components/admin/dish-form";
import { Heading } from "@/components/ui/heading";
import { getAdminDish } from "@/features/admin/service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit dish" };

export default async function EditDishPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const dish = await getAdminDish(id);
  if (!dish) {
    notFound();
  }

  return (
    <>
      <Heading as="h1" size="headline-medium">
        Edit dish
      </Heading>
      <DishForm dish={dish} />
    </>
  );
}
