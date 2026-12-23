import { DishForm } from "@/components/admin/dish-form";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";

export const metadata = { title: "New dish" };

export default function NewDishPage() {
  return (
    <>
      <BackLink href="/admin/catalog" label="Back to catalog" />
      <Heading as="h1" size="headline-medium">
        New dish
      </Heading>
      <DishForm />
    </>
  );
}
