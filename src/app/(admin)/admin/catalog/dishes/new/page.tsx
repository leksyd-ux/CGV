import { DishForm } from "@/components/admin/dish-form";
import { Heading } from "@/components/ui/heading";

export const metadata = { title: "New dish" };

export default function NewDishPage() {
  return (
    <>
      <Heading as="h1" size="headline-medium">
        New dish
      </Heading>
      <DishForm />
    </>
  );
}
