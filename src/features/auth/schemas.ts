import { z } from "zod";
import { PASSWORD_REQUIREMENTS } from "@/lib/password-policy";

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be 128 characters or fewer.")
  .superRefine((password, ctx) => {
    for (const requirement of PASSWORD_REQUIREMENTS) {
      if (!requirement.test(password)) {
        ctx.addIssue({ code: "custom", message: requirement.message });
      }
    }
  });

export const emailPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(255)
    // Owner anti-abuse rule: plus-address aliases are blocked at sign-up so one
    // person cannot farm multiple accounts from a single mailbox.
    .refine((value) => !value.includes("+"), {
      message: "Email addresses cannot contain '+'.",
    })
    // Lowercase at the edge so casing never creates a duplicate identity.
    .transform((value) => value.toLowerCase()),
  password: passwordSchema,
});

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(255)
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Enter your password.").max(128),
});

// One-time first-owner setup. The token is a server-only environment value.
export const ownerSetupSchema = emailPasswordSchema.extend({
  token: z
    .string()
    .trim()
    .min(1, "Enter the owner setup code.")
    .max(256),
});

export const ownerClaimSchema = z.object({
  token: z
    .string()
    .trim()
    .min(1, "Enter the owner setup code.")
    .max(256),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(255)
    .transform((value) => value.toLowerCase()),
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

// FR-001, FR-002: Nigerian mobile numbers use +234 followed by 10 digits.
// Accept local format (080..., 070...) and normalize to canonical +234 form.
export const nigerianPhoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ""))
  .transform((value) => {
    if (/^0\d{10}$/.test(value)) {
      return `+234${value.slice(1)}`;
    }
    if (/^234\d{10}$/.test(value)) {
      return `+${value}`;
    }
    return value;
  })
  .refine((value) => /^\+234\d{10}$/.test(value), {
    message:
      "Enter a valid Nigerian phone number (for example 08012345678 or +2348012345678).",
  });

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

export const verifyEmailOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(255)
    .transform((value) => value.toLowerCase())
    .optional(),
  code: z.string().trim().regex(/^\d{6,8}$/, "Enter the code from your email."),
});

export type EmailPasswordInput = z.infer<typeof emailPasswordSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type OwnerSetupInput = z.infer<typeof ownerSetupSchema>;
export type OwnerClaimInput = z.infer<typeof ownerClaimSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type RequestPhoneOtpInput = z.infer<typeof requestPhoneOtpSchema>;
export type VerifyPhoneOtpInput = z.infer<typeof verifyPhoneOtpSchema>;
