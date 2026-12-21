import { z } from "zod";

export const refundReasonSchema = z.enum([
  "WRONG_ITEM",
  "MISSING_ITEM",
  "SPOILED_OR_OFF",
  "DAMAGED_PACK",
  "WRONG_PORTION",
  "LATE_DELIVERY",
  "NOT_RECEIVED",
  "OTHER",
]);

export const complaintPointSchema = z
  .string()
  .trim()
  .min(1, "Enter a short detail.")
  .max(100, "Each point must be 100 characters or fewer.");

export const submitComplaintSchema = z.object({
  orderId: z.string().uuid("Invalid order."),
  subOrderId: z.string().uuid("Choose an order section."),
  reason: refundReasonSchema,
  requestedAmountKobo: z
    .number()
    .int("Amount must be a whole number in kobo.")
    .positive("Enter an amount above zero."),
  points: z
    .array(complaintPointSchema)
    .max(5, "Add up to 5 points.")
    .default([]),
});

export const adminDecisionSchema = z
  .object({
    claimId: z.string().uuid("Invalid complaint."),
    decision: z.enum([
      "APPROVE_FULL",
      "APPROVE_PARTIAL",
      "REJECT",
      "REQUEST_MORE_EVIDENCE",
    ]),
    amountKobo: z.number().int().positive().optional(),
    reason: z
      .string()
      .trim()
      .min(3, "Write a short reason for this decision.")
      .max(500, "Reason must be 500 characters or fewer."),
  })
  .superRefine((value, ctx) => {
    if (value.decision === "APPROVE_PARTIAL" && !value.amountKobo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountKobo"],
        message: "Enter a partial refund amount.",
      });
    }
  });

export const claimComplaintSchema = z.object({
  claimId: z.string().uuid("Invalid complaint."),
});

export const toggleComplaintHandlerSchema = z.object({
  userId: z.string().uuid("Invalid staff user."),
  isComplaintHandler: z.boolean(),
});
