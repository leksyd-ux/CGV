"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CatalogImageUpload } from "@/components/admin/catalog-image-upload";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { TextArea } from "@/components/ui/text-area";
import { saveDishAction } from "@/features/admin/actions";
import type { AdminDish } from "@/features/admin/catalog-types";
import { parseNairaToKobo } from "@/lib/money";

type PortionDraft = {
  key: string;
  id?: string;
  label: string;
  priceNaira: string;
};

type DishFormProps = {
  dish?: AdminDish;
};

const BOWL_SIZES = ["1 ltr", "2.5 ltr", "5 ltr", "10 ltr"] as const;

function normalizePortionLabel(
  label: string,
  taken: ReadonlySet<string>,
): string {
  const normalized = label.trim().replace(/\s*l$/i, " ltr");
  if (
    (BOWL_SIZES as readonly string[]).includes(normalized) &&
    !taken.has(normalized)
  ) {
    return normalized;
  }
  return BOWL_SIZES.find((size) => !taken.has(size)) ?? normalized;
}

function initialPortions(dish?: AdminDish): PortionDraft[] {
  const active = dish?.portions.filter((portion) => portion.isActive) ?? [];
  if (active.length === 0) {
    return [{ key: "new-0", label: BOWL_SIZES[0], priceNaira: "" }];
  }
  const taken = new Set<string>();
  return active.map((portion) => {
    const label = normalizePortionLabel(portion.label, taken);
    taken.add(label);
    return {
      key: portion.id,
      id: portion.id,
      label,
      priceNaira: (portion.priceKobo / 100).toFixed(2).replace(/\.00$/, ""),
    };
  });
}

export function DishForm({ dish }: DishFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(dish?.name ?? "");
  const [description, setDescription] = useState(dish?.description ?? "");
  const [ingredients, setIngredients] = useState(dish?.ingredients ?? "");
  const [imageUrl, setImageUrl] = useState(dish?.imageUrl ?? "");
  const [altText, setAltText] = useState(dish?.altText ?? "");
  const [isPublished, setIsPublished] = useState(dish?.isPublished ?? false);
  const [isSoldOut, setIsSoldOut] = useState(dish?.isSoldOut ?? false);
  const [portions, setPortions] = useState<PortionDraft[]>(() =>
    initialPortions(dish),
  );
  const [error, setError] = useState<string | null>(null);

  function updatePortion(
    key: string,
    field: "label" | "priceNaira",
    value: string,
  ): void {
    setPortions((current) =>
      current.map((portion) =>
        portion.key === key ? { ...portion, [field]: value } : portion,
      ),
    );
  }

  function addPortion(): void {
    setPortions((current) => {
      const taken = new Set(current.map((portion) => portion.label));
      const label =
        BOWL_SIZES.find((size) => !taken.has(size)) ?? BOWL_SIZES[0];
      return [
        ...current,
        {
          key: `new-${Date.now()}-${current.length}`,
          label,
          priceNaira: "",
        },
      ];
    });
  }

  function removePortion(key: string): void {
    setPortions((current) =>
      current.length > 1
        ? current.filter((portion) => portion.key !== key)
        : current,
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);

    const parsedPortions = portions.map((portion, index) => {
      const priceKobo = parseNairaToKobo(portion.priceNaira);
      return {
        id: portion.id,
        label: portion.label.trim(),
        priceKobo: priceKobo ?? Number.NaN,
        sortOrder: index,
      };
    });

    if (parsedPortions.some((portion) => !Number.isFinite(portion.priceKobo))) {
      setError("Enter a valid price for every bowl size.");
      return;
    }

    startTransition(async () => {
      const result = await saveDishAction({
        id: dish?.id,
        input: {
          name,
          description,
          ingredients,
          imageUrl: imageUrl.trim() || undefined,
          altText: altText.trim() || undefined,
          isPublished,
          isSoldOut,
          portions: parsedPortions,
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
        id="dish-name"
        label="Dish name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={150}
        required
      />
      <TextArea
        id="dish-description"
        label="Description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        maxLength={1000}
        required
      />
      <TextArea
        id="dish-ingredients"
        label="Ingredients"
        hint="List ingredients separated by commas."
        value={ingredients}
        onChange={(event) => setIngredients(event.target.value)}
        maxLength={4000}
        required
      />

      <div className="flex flex-col gap-small-spacing rounded-large border border-outline-variant p-base-spacing">
        <p className="font-body text-label-large text-text">Dish image</p>
        <CatalogImageUpload
          onUploaded={(url) => setImageUrl(url)}
          disabled={pending}
        />
        <TextInput
          id="dish-image"
          label="Image URL"
          hint="Optional. Upload above or paste a hosted image URL."
          value={imageUrl}
          onChange={(event) => setImageUrl(event.target.value)}
          maxLength={500}
        />
        <TextInput
          id="dish-alt"
          label="Image description"
          hint="Required when an image is set; read by screen readers."
          value={altText}
          onChange={(event) => setAltText(event.target.value)}
          maxLength={300}
          required={Boolean(imageUrl.trim())}
        />
        {imageUrl ? (
          <div className="overflow-hidden rounded-medium border border-outline-variant">
            {/* eslint-disable-next-line @next/next/no-img-element -- Admin-supplied image URLs are remote. */}
            <img
              src={imageUrl}
              alt={altText || "Dish preview"}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-small-spacing rounded-large border border-outline-variant p-base-spacing">
        <legend className="px-extra-small-spacing font-body text-label-large text-text">
          Bowl sizes and prices
        </legend>
        <p className="font-body text-body-small text-text-muted">
          Choose up to 2 bowl sizes (1 ltr, 2.5 ltr, 5 ltr, or 10 ltr). The
          server stores prices in kobo.
        </p>

        {portions.map((portion, index) => (
          <div
            key={portion.key}
            className="grid gap-small-spacing rounded-medium bg-surface-variant p-base-spacing sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
          >
            <div className="flex flex-col gap-extra-small-spacing">
              <label
                htmlFor={`portion-label-${portion.key}`}
                className="font-body text-label-large text-text"
              >
                {`Size ${index + 1}`}
              </label>
              <select
                id={`portion-label-${portion.key}`}
                value={portion.label}
                onChange={(event) =>
                  updatePortion(portion.key, "label", event.target.value)
                }
                required
                className="min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                {BOWL_SIZES.map((size) => {
                  const usedElsewhere = portions.some(
                    (other) =>
                      other.key !== portion.key && other.label === size,
                  );
                  return (
                    <option key={size} value={size} disabled={usedElsewhere}>
                      {size}
                    </option>
                  );
                })}
              </select>
            </div>
            <TextInput
              id={`portion-price-${portion.key}`}
              label="Price (₦)"
              inputMode="decimal"
              value={portion.priceNaira}
              onChange={(event) =>
                updatePortion(portion.key, "priceNaira", event.target.value)
              }
              placeholder="25000"
              required
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => removePortion(portion.key)}
              disabled={portions.length === 1 || pending}
            >
              Remove
            </Button>
          </div>
        ))}

        <div>
          <Button
            type="button"
            variant="secondary"
            onClick={addPortion}
            disabled={portions.length >= 10 || pending}
          >
            Add bowl size
          </Button>
        </div>
      </fieldset>

      <div className="flex flex-col gap-small-spacing rounded-large border border-outline-variant p-base-spacing">
        <label className="flex min-h-[44px] items-center gap-small-spacing font-body text-body-medium text-text">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
            className="h-5 w-5"
          />
          Publish this dish to customers
        </label>
        <label className="flex min-h-[44px] items-center gap-small-spacing font-body text-body-medium text-text">
          <input
            type="checkbox"
            checked={isSoldOut}
            onChange={(event) => setIsSoldOut(event.target.checked)}
            className="h-5 w-5"
          />
          Mark as sold out
        </label>
      </div>

      <div className="flex flex-wrap gap-small-spacing">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : dish ? "Save dish" : "Create dish"}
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
