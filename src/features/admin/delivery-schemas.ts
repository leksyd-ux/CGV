import { z } from "zod";

export const zoneInputSchema = z.object({
  name: z.string().trim().min(2, "Enter a zone name.").max(100),
  feeKobo: z.number().int().min(0, "Enter a valid delivery fee."),
  isActive: z.boolean(),
});

export const saveZonePayloadSchema = z.object({
  id: z.string().uuid().optional(),
  input: zoneInputSchema,
});

export const seedWindowsPayloadSchema = z.object({
  zoneId: z.string().uuid("Choose a zone."),
});

export const areaInputSchema = z.object({
  zoneId: z.string().uuid("Choose a zone."),
  name: z.string().trim().min(2, "Enter an area or subdivision.").max(100),
  isActive: z.boolean().optional().default(true),
});

export const saveAreaPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  input: areaInputSchema,
});

export const capacityEntrySchema = z.object({
  windowId: z.string().uuid("Choose a window."),
  capacity: z.number().int().min(0, "Capacity must be a whole number."),
});

export const setCapacitiesPayloadSchema = z.object({
  zoneId: z.string().uuid("Choose a zone."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date."),
  entries: z.array(capacityEntrySchema).max(50),
});

export const incidentInputSchema = z.object({
  occurredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the date."),
  description: z
    .string()
    .trim()
    .min(10, "Describe the incident in at least 10 characters.")
    .max(4000),
  actionTaken: z.string().trim().min(5, "Record the action taken.").max(4000),
});

export type ZoneInput = z.infer<typeof zoneInputSchema>;
export type AreaInput = z.infer<typeof areaInputSchema>;
export type CapacityEntry = z.infer<typeof capacityEntrySchema>;
export type IncidentInput = z.infer<typeof incidentInputSchema>;
