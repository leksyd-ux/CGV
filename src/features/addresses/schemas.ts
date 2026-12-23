import { z } from "zod";
import { nigerianPhoneSchema } from "@/features/auth/schemas";

const optionalPhoneSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  nigerianPhoneSchema.optional(),
);

export const addressInputSchema = z.object({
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

export const addressIdSchema = z.object({
  addressId: z.string().uuid("Choose a valid address."),
});

export const updateAddressSchema = addressIdSchema.extend(
  addressInputSchema.shape,
);

export type AddressInputData = z.infer<typeof addressInputSchema>;
