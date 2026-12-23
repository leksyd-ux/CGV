"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  claimComplaintAtomically,
  createRefundClaim,
  recordComplaintDecision,
  setComplaintHandlerFlag,
  type StoredEvidencePhoto,
} from "@/features/complaints/repository";
import {
  adminDecisionSchema,
  claimComplaintSchema,
  submitComplaintSchema,
  toggleComplaintHandlerSchema,
} from "@/features/complaints/schemas";
import {
  detectImageMimeType,
  MAX_COMPLAINT_PHOTO_BYTES,
  MAX_COMPLAINT_PHOTOS,
  stripImageMetadata,
} from "@/features/complaints/status";
import type { Result } from "@/lib/result";
import { getCurrentUserSession } from "@/server/auth/session";
import { createSupabaseAdminClient } from "@/server/auth/supabase-admin";
import { insertEmailNotificationOnce } from "@/server/db/notification-repository";
import { logger } from "@/server/logger";

const CLAIM_EVIDENCE_BUCKET = "claim-evidence";

function canHandleComplaints(user: {
  role: string;
  isComplaintHandler: boolean;
}): boolean {
  return (
    user.role === "SUPER_ADMIN" ||
    (user.role === "ADMIN" && user.isComplaintHandler)
  );
}

function extensionForMime(
  mime: "image/jpeg" | "image/png" | "image/webp",
): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
  }
}

async function validateAndStorePhotos(
  files: File[],
): Promise<Result<StoredEvidencePhoto[]>> {
  if (files.length === 0) {
    return { ok: true, data: [] };
  }
  if (files.length > MAX_COMPLAINT_PHOTOS) {
    return {
      ok: false,
      error: `Upload up to ${MAX_COMPLAINT_PHOTOS} photos only.`,
    };
  }

  const prepared: Array<{
    bytes: Uint8Array;
    mime: "image/jpeg" | "image/png" | "image/webp";
    sha256: string;
  }> = [];

  for (const file of files) {
    if (file.size === 0) continue;
    if (file.size > MAX_COMPLAINT_PHOTO_BYTES) {
      return { ok: false, error: "Each photo must be 5 MB or smaller." };
    }
    const raw = new Uint8Array(await file.arrayBuffer());
    const mime = detectImageMimeType(raw);
    if (!mime) {
      return {
        ok: false,
        error: "Only JPEG, PNG, or WebP images are allowed.",
      };
    }
    const stripped = stripImageMetadata(raw, mime);
    const sha256 = createHash("sha256").update(stripped).digest("hex");
    prepared.push({ bytes: stripped, mime, sha256 });
  }

  if (prepared.length === 0) {
    return { ok: true, data: [] };
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient.ok) {
    return {
      ok: false,
      error: "Photo storage is not configured. Set SUPABASE_SERVICE_ROLE_KEY (server-only) and create a private 'claim-evidence' bucket in Supabase Storage.",
    };
  }

  const stored: StoredEvidencePhoto[] = [];
  for (const item of prepared) {
    const objectPath = `claims/${randomUUID()}.${extensionForMime(item.mime)}`;
    const { error } = await adminClient.data.storage
      .from(CLAIM_EVIDENCE_BUCKET)
      .upload(objectPath, item.bytes, {
        contentType: item.mime,
        upsert: false,
      });

    if (error) {
      logger.error("complaints.photo.upload_failed", { reason: error.message });
      // R41: claim photos must be stored in a private bucket; do not fall back to public storage.
      if (error.message.toLowerCase().includes("bucket") && error.message.toLowerCase().includes("not found")) {
        return {
          ok: false,
          error: "Photo storage bucket 'claim-evidence' is missing. Create a PRIVATE Supabase Storage bucket named 'claim-evidence' (and keep SUPABASE_SERVICE_ROLE_KEY set).",
        };
      }
      return { ok: false, error: "Could not save one of your photos. Please try again." };
    }

    stored.push({ photoPath: objectPath, sha256: item.sha256 });
  }

  return { ok: true, data: stored };
}

export async function submitComplaintAction(
  formData: FormData,
): Promise<Result<{ referenceCode: string; responseDeadlineAt: string }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to submit a complaint." };
  }

  const rawPoints = formData
    .getAll("points")
    .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
    .filter((entry) => entry.length > 0);

  const requestedAmountRaw = Number(formData.get("requestedAmountKobo"));
  const parsed = submitComplaintSchema.safeParse({
    orderId: formData.get("orderId"),
    subOrderId: formData.get("subOrderId"),
    reason: formData.get("reason"),
    requestedAmountKobo: requestedAmountRaw,
    points: rawPoints,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your complaint details.",
    };
  }

  const files = formData
    .getAll("photos")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  const photoResult = await validateAndStorePhotos(files);
  if (!photoResult.ok) {
    return photoResult;
  }

  try {
    const result = await createRefundClaim({
      customerId: user.id,
      ...parsed.data,
      photos: photoResult.data,
    });

    if (!result.ok) {
      return result;
    }

    revalidatePath(`/orders/${parsed.data.orderId}`);
    revalidatePath("/complaints");
    return {
      ok: true,
      data: {
        referenceCode: result.data.referenceCode,
        responseDeadlineAt: result.data.responseDeadlineAt.toISOString(),
      },
    };
  } catch (error) {
    logger.error("complaints.submit.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not submit your complaint. Please try again.",
    };
  }
}

export async function claimComplaintAction(
  raw: unknown,
): Promise<Result<{ claimedAt: string }>> {
  const user = await getCurrentUserSession();
  if (!user || !canHandleComplaints(user)) {
    return { ok: false, error: "Not authorized to claim complaints." };
  }

  const parsed = claimComplaintSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid complaint." };
  }

  const result = await claimComplaintAtomically({
    claimId: parsed.data.claimId,
    adminId: user.id,
  });

  if (!result.ok) {
    return result;
  }

  revalidatePath("/admin/complaints");
  revalidatePath(`/admin/complaints/${parsed.data.claimId}`);
  return { ok: true, data: { claimedAt: result.data.claimedAt.toISOString() } };
}

export async function decideComplaintAction(
  raw: unknown,
): Promise<Result<{ status: string }>> {
  const user = await getCurrentUserSession();
  if (!user || !canHandleComplaints(user)) {
    return { ok: false, error: "Not authorized to decide complaints." };
  }

  const parsed = adminDecisionSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your decision details.",
    };
  }

  const result = await recordComplaintDecision({
    claimId: parsed.data.claimId,
    adminId: user.id,
    decision: parsed.data.decision,
    amountKobo: parsed.data.amountKobo,
    reason: parsed.data.reason,
  });

  if (!result.ok) {
    return result;
  }

  try {
    await insertEmailNotificationOnce({
      userId: user.id,
      template: "COMPLAINT_DECISION",
      payload: {
        entityId: parsed.data.claimId,
        status: result.data.status,
      },
      idempotencyKey: `COMPLAINT_DECISION:${parsed.data.claimId}:${result.data.status}:v1`,
    });
  } catch (err) {
    logger.warn("complaints.decision_notification.failed", {
      reason: err instanceof Error ? err.message : "unknown",
    });
  }

  try {
    await insertEmailNotificationOnce({
      userId: user.id,
      template: "COMPLAINT_DECISION",
      payload: {
        entityId: parsed.data.claimId,
        status: result.data.status,
      },
      idempotencyKey: `COMPLAINT_DECISION:${parsed.data.claimId}:${result.data.status}:v1`,
    });
  } catch (err) {
    logger.warn("complaints.decision_notification.failed", {
      reason: err instanceof Error ? err.message : "unknown",
    });
  }

  revalidatePath("/admin/complaints");
  revalidatePath(`/admin/complaints/${parsed.data.claimId}`);
  return { ok: true, data: { status: result.data.status } };
}

export async function toggleComplaintHandlerAction(
  raw: unknown,
): Promise<Result<{ isComplaintHandler: boolean }>> {
  const user = await getCurrentUserSession();
  if (!user || user.role !== "SUPER_ADMIN") {
    return { ok: false, error: "Only the owner can assign handlers." };
  }

  const parsed = toggleComplaintHandlerSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid request." };
  }

  const result = await setComplaintHandlerFlag({
    actorId: user.id,
    targetUserId: parsed.data.userId,
    isComplaintHandler: parsed.data.isComplaintHandler,
  });

  if (result.ok) {
    revalidatePath("/admin/staff");
  }
  return result;
}
