import { z } from "zod";

const portionSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1, "Enter a bowl size.").max(50),
  priceKobo: z.number().int().positive("Enter a price above zero."),
  sortOrder: z.number().int().min(0).max(100).optional(),
});

export const dishInputSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a dish name.").max(150),
    description: z
      .string()
      .trim()
      .min(10, "Describe the dish in at least 10 characters.")
      .max(1000),
    ingredients: z.string().trim().min(2, "List the ingredients.").max(4000),
    imageUrl: z.string().trim().max(500).optional(),
    altText: z.string().trim().max(300).optional(),
    isPublished: z.boolean(),
    isSoldOut: z.boolean(),
    portions: z
      .array(portionSchema)
      .min(1, "Add at least one bowl size.")
      .max(10, "Add no more than 10 bowl sizes."),
  })
  .superRefine((value, ctx) => {
    const labels = new Set<string>();
    for (const [index, portion] of value.portions.entries()) {
      const label = portion.label.toLowerCase();
      if (labels.has(label)) {
        ctx.addIssue({
          code: "custom",
          message: "Bowl size labels must be unique.",
          path: ["portions", index, "label"],
        });
      }
      labels.add(label);
    }
    if (value.imageUrl && !value.altText) {
      ctx.addIssue({
        code: "custom",
        message: "Add image description text when an image is set.",
        path: ["altText"],
      });
    }
  });

export const productInputSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a product name.").max(150),
    brand: z.string().trim().min(1, "Enter a brand.").max(100),
    origin: z.string().trim().min(1, "Enter the origin.").max(100),
    isImported: z.boolean(),
    productType: z.enum(["DRY", "WET"]),
    categoryName: z.string().trim().min(1, "Enter a category.").max(100),
    sizeLabel: z.string().trim().min(1, "Enter a size.").max(50),
    priceKobo: z.number().int().positive("Enter a price above zero."),
    imageUrl: z.string().trim().min(1, "Enter an image URL.").max(500),
    altText: z
      .string()
      .trim()
      .min(5, "Describe the image for screen readers.")
      .max(300),
    sourcingNote: z.string().trim().max(300).optional(),
    shelfLifeNote: z.string().trim().max(300).optional(),
    stockQuantity: z.number().int().min(0),
    lowStockThreshold: z.number().int().min(0),
    isPublished: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (
      value.productType === "WET" &&
      value.isPublished &&
      !value.shelfLifeNote
    ) {
      ctx.addIssue({
        code: "custom",
        message: "A published WET product needs a shelf-life note.",
        path: ["shelfLifeNote"],
      });
    }
  });

export const saveDishPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  input: dishInputSchema,
});

export const saveProductPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  input: productInputSchema,
});

export type DishInput = z.infer<typeof dishInputSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
