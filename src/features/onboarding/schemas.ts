import { z } from "zod";
import { nigerianPhoneSchema } from "@/features/auth/schemas";

const optionalPhoneSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  nigerianPhoneSchema.optional(),
);

export const marketingChoiceSchema = z.object({
  marketingOptIn: z.boolean(),
});

export const profileNameSchema = z.object({
  name: z
    .string()
    .trim()
    .max(100, "Name must be 100 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const onboardingAddressSchema = z.object({
  label: z.string().trim().min(1, "Enter an address label.").max(50),
  area: z.string().trim().min(1, "Enter your area.").max(100),
  areaId: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().uuid("Select a delivery area.").optional(),
  ),
  street: z.string().trim().min(1, "Enter your street address.").max(200),
  landmark: z.string().trim().max(200).optional(),
  phone: optionalPhoneSchema,
  zoneId: z.string().uuid("Select a delivery area."),
});

export type OnboardingAddressInput = z.infer<typeof onboardingAddressSchema>;
