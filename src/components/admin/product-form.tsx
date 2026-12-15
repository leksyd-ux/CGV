"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CatalogImageUpload } from "@/components/admin/catalog-image-upload";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { TextArea } from "@/components/ui/text-area";
import { saveProductAction } from "@/features/admin/actions";
import type { AdminProduct } from "@/features/admin/catalog-types";
import { parseNairaToKobo } from "@/lib/money";

type ProductFormProps = {
  product?: AdminProduct;
};

export function ProductForm({ product }: ProductFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(product?.name ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [origin, setOrigin] = useState(product?.origin ?? "");
  const [categoryName, setCategoryName] = useState(product?.categoryName ?? "");
  const [sizeLabel, setSizeLabel] = useState(product?.sizeLabel ?? "");
  const [priceNaira, setPriceNaira] = useState(
    product ? (product.priceKobo / 100).toFixed(2).replace(/\.00$/, "") : "",
  );
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [altText, setAltText] = useState(product?.altText ?? "");
  const [sourcingNote, setSourcingNote] = useState(product?.sourcingNote ?? "");
  const [shelfLifeNote, setShelfLifeNote] = useState(
    product?.shelfLifeNote ?? "",
  );
  const [stockQuantity, setStockQuantity] = useState(
    String(product?.stockQuantity ?? 0),
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(product?.lowStockThreshold ?? 5),
  );
  const [isImported, setIsImported] = useState(product?.isImported ?? false);
  const [productType, setProductType] = useState<"DRY" | "WET">(
    product?.productType ?? "DRY",
  );
  const [isPublished, setIsPublished] = useState(product?.isPublished ?? false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);

    const priceKobo = parseNairaToKobo(priceNaira);
    if (priceKobo === null) {
      setError("Enter a valid price.");
      return;
    }

    startTransition(async () => {
      const result = await saveProductAction({
        id: product?.id,
        input: {
          name,
          brand,
          origin,
          isImported,
          productType,
          categoryName,
          sizeLabel,
          priceKobo,
          imageUrl,
          altText,
          sourcingNote,
          shelfLifeNote,
          stockQuantity: Number(stockQuantity),
          lowStockThreshold: Number(lowStockThreshold),
          isPublished,
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push("/admin/catalog");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-large-spacing"
    >
      {error ? (
        <div
          role="alert"
          className="rounded-medium bg-error-container px-base-spacing py-small-spacing font-body text-body-medium text-on-error-container"
        >
          {error}
        </div>
      ) : null}

      <TextInput
        id="product-name"
        label="Product name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={150}
        required
      />
      <div className="grid gap-small-spacing sm:grid-cols-2">
        <TextInput
          id="product-brand"
          label="Brand"
          value={brand}
          onChange={(event) => setBrand(event.target.value)}
          maxLength={100}
          required
        />
        <TextInput
          id="product-origin"
          label="Origin"
          value={origin}
          onChange={(event) => setOrigin(event.target.value)}
          maxLength={100}
          required
        />
      </div>

      <div className="grid gap-small-spacing sm:grid-cols-2">
        <TextInput
          id="product-category"
          label="Category"
          hint="A new category is created when needed."
          value={categoryName}
          onChange={(event) => setCategoryName(event.target.value)}
          maxLength={100}
          required
        />
        <div className="flex flex-col gap-extra-small-spacing">
          <label
            htmlFor="product-type"
            className="font-body text-label-large text-text"
          >
            Product type
          </label>
          <select
            id="product-type"
            value={productType}
            onChange={(event) =>
              setProductType(event.target.value === "WET" ? "WET" : "DRY")
            }
            className="min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <option value="DRY">DRY</option>
            <option value="WET">WET</option>
          </select>
        </div>
      </div>

      <div className="grid gap-small-spacing sm:grid-cols-2">
        <TextInput
          id="product-size"
          label="Size"
          value={sizeLabel}
          onChange={(event) => setSizeLabel(event.target.value)}
          placeholder="500 g"
          maxLength={50}
          required
        />
        <TextInput
          id="product-price"
          label="Price (₦)"
          inputMode="decimal"
          value={priceNaira}
          onChange={(event) => setPriceNaira(event.target.value)}
          placeholder="4500"
          required
        />
      </div>

      <CatalogImageUpload
        onUploaded={(url) => setImageUrl(url)}
        disabled={pending}
      />
      <TextInput
        id="product-image"
        label="Image URL"
        hint="Use a local path such as /catalog/placeholder-product.svg or a full URL."
        value={imageUrl}
        onChange={(event) => setImageUrl(event.target.value)}
        maxLength={500}
        required
      />
      {imageUrl ? (
        <div className="overflow-hidden rounded-medium border border-outline-variant">
          {/* eslint-disable-next-line @next/next/no-img-element -- Admin-supplied image URLs are remote. */}
          <img
            src={imageUrl}
            alt={altText || "Product preview"}
            className="aspect-[4/3] w-48 object-cover"
          />
        </div>
      ) : null}
      <TextInput
        id="product-alt"
        label="Image description"
        hint="Read by screen readers."
        value={altText}
        onChange={(event) => setAltText(event.target.value)}
        maxLength={300}
        required
      />
      <TextArea
        id="product-sourcing"
        label="Sourcing note"
        value={sourcingNote}
        onChange={(event) => setSourcingNote(event.target.value)}
        maxLength={300}
      />
      <TextArea
        id="product-shelf-life"
        label="Shelf-life note"
        hint="Required before a WET product can be published."
        value={shelfLifeNote}
        onChange={(event) => setShelfLifeNote(event.target.value)}
        maxLength={300}
      />

      <div className="grid gap-small-spacing sm:grid-cols-2">
        <TextInput
          id="product-stock"
          label="Stock quantity"
          inputMode="numeric"
          value={stockQuantity}
          onChange={(event) => setStockQuantity(event.target.value)}
          required
        />
        <TextInput
          id="product-low-stock"
          label="Low-stock threshold"
          inputMode="numeric"
          value={lowStockThreshold}
          onChange={(event) => setLowStockThreshold(event.target.value)}
          required
        />
      </div>

      <div className="flex flex-col gap-small-spacing rounded-large border border-outline-variant p-base-spacing">
        <label className="flex min-h-[44px] items-center gap-small-spacing font-body text-body-medium text-text">
          <input
            type="checkbox"
            checked={isImported}
            onChange={(event) => setIsImported(event.target.checked)}
            className="h-5 w-5"
          />
          Imported product
        </label>
        <label className="flex min-h-[44px] items-center gap-small-spacing font-body text-body-medium text-text">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
            className="h-5 w-5"
          />
          Publish this product to customers
        </label>
      </div>

      <div className="flex flex-wrap gap-small-spacing">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : product ? "Save product" : "Create product"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push("/admin/catalog")}
          disabled={pending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
