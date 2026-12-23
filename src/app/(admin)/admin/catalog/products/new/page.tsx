import { ProductForm } from "@/components/admin/product-form";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";

export const metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <BackLink href="/admin/catalog" label="Back to catalog" />
      <Heading as="h1" size="headline-medium">
        New pantry product
      </Heading>
      <ProductForm />
    </>
  );
}
