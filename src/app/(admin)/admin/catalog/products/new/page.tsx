import { ProductForm } from "@/components/admin/product-form";
import { Heading } from "@/components/ui/heading";

export const metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <Heading as="h1" size="headline-medium">
        New pantry product
      </Heading>
      <ProductForm />
    </>
  );
}
