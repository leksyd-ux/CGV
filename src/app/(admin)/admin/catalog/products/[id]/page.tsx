import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { Heading } from "@/components/ui/heading";
import { getAdminProduct } from "@/features/admin/service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getAdminProduct(id);
  if (!product) {
    notFound();
  }

  return (
    <>
      <Heading as="h1" size="headline-medium">
        Edit pantry product
      </Heading>
      <ProductForm product={product} />
    </>
  );
}
