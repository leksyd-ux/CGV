import { z } from "zod";

export const DEFAULT_APPROVED_TAGS = [
  "vegetarian",
  "vegan",
  "contains nuts",
  "contains gluten",
  "contains dairy",
  "contains egg",
] as const;

const tagSuggestionSchema = z.object({
  name: z.string().max(50),
  confidence: z.number().min(0).max(1),
  reasoningShort: z.string().max(200).optional().default(""),
});

export const tagSuggestionOutputSchema = z.object({
  item_id: z.string().uuid(),
  item_type: z.enum(["DISH", "PRODUCT"]),
  suggestions: z.array(tagSuggestionSchema).max(6),
});

export type TagSuggestionOutput = z.infer<typeof tagSuggestionOutputSchema>;

export type MinimizedTagInput = {
  itemId: string;
  itemType: "DISH" | "PRODUCT";
  name: string;
  description?: string;
  ingredients?: string;
  brand?: string;
  origin?: string;
  productType?: "DRY" | "WET";
  categoryName?: string;
  sourcingNote?: string;
  shelfLifeNote?: string;
  allowedTags: string[];
};
