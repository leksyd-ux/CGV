"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUserSession } from "@/server/auth/session";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";
import type { Result } from "@/lib/result";

const reviewSchema = z.object({
  tagId: z.string().uuid(),
  decision: z.enum(["APPROVE", "REJECT"]),
});

export async function reviewSuggestedTagAction(raw: unknown): Promise<Result<{ ok: true }>> {
  const user = await getCurrentUserSession();
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return { ok: false, error: "Not authorized." };
  }
  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid tag action." };
  }

  const status = parsed.data.decision === "APPROVE" ? "APPROVED" : "REJECTED";
  const updated = await db.$transaction(async (tx) => {
    const tag = await tx.itemTag.findUnique({
      where: { id: parsed.data.tagId },
      select: { id: true, dishId: true, productId: true, approvedTagId: true, status: true, suggestedName: true },
    });
    if (!tag) return null;
    if (tag.status !== "PENDING_REVIEW") return tag;
    // R20: only APPROVED tags with an ApprovedTag link can be shown to customers.
    if (status === "APPROVED" && !tag.approvedTagId) {
      throw new Error("Cannot approve a tag without an approved tag mapping.");
    }
    const next = await tx.itemTag.update({
      where: { id: tag.id },
      data: { status, reviewedById: user.id, reviewedAt: new Date() },
      select: { id: true, dishId: true, productId: true, status: true, suggestedName: true },
    });
    await writeAudit(
      {
        actorType: "USER",
        actorId: user.id,
        action: "TAG_REVIEWED",
        targetType: "ItemTag",
        targetId: tag.id,
        after: { status, suggestedName: tag.suggestedName, dishId: tag.dishId, productId: tag.productId },
      },
      tx,
    );
    return next;
  });

  if (!updated) return { ok: false, error: "Tag not found." };
  revalidatePath("/admin/catalog");
  revalidatePath("/pantry");
  revalidatePath("/kitchen");
  return { ok: true, data: { ok: true } };
}
