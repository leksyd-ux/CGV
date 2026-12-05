import { z } from "zod";

export const emailPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer."),
});

// FR-001, FR-002: Nigerian mobile numbers use +234 followed by 10 digits.
export const nigerianPhoneSchema = z
  .string()
  .trim()
  .regex(
    /^\+234\d{10}$/,
    "Enter a valid Nigerian phone number starting with +234.",
  );

export const requestPhoneOtpSchema = z.object({
  phone: nigerianPhoneSchema,
});

export const verifyPhoneOtpSchema = z.object({
  phone: nigerianPhoneSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export type EmailPasswordInput = z.infer<typeof emailPasswordSchema>;
export type RequestPhoneOtpInput = z.infer<typeof requestPhoneOtpSchema>;
export type VerifyPhoneOtpInput = z.infer<typeof verifyPhoneOtpSchema>;
