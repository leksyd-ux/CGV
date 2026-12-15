import { randomUUID } from "node:crypto";
import type { Result } from "@/lib/result";
import { createSupabaseServerClient } from "@/server/auth/supabase";
import { logger } from "@/server/logger";

const MAX_BYTES = 5 * 1024 * 1024;
const BUCKET = "catalog-media";
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function uploadCatalogImage(
  file: File,
): Promise<Result<{ url: string }>> {
  if (!ALLOWED_TYPES[file.type]) {
    return { ok: false, error: "Choose a JPG, PNG or WebP image." };
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return { ok: false, error: "Images must be 5 MB or smaller." };
  }

  const clientResult = await createSupabaseServerClient();
  if (!clientResult.ok) {
    return { ok: false, error: "Storage is not configured yet." };
  }
  const client = clientResult.data;

  try {
    const extension = ALLOWED_TYPES[file.type];
    const path = `catalog/${randomUUID()}.${extension}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: uploadError } = await client.storage
      .from(BUCKET)
      .upload(path, bytes, { contentType: file.type, upsert: false });
    if (uploadError) {
      logger.error("catalog_media.upload_failed", {
        reason: uploadError.message,
      });
      return { ok: false, error: "Could not upload this image. Please try again." };
    }

    const { data } = client.storage.from(BUCKET).getPublicUrl(path);
    return { ok: true, data: { url: data.publicUrl } };
  } catch (error) {
    logger.error("catalog_media.unexpected_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, error: "Could not upload this image. Please try again." };
  }
}
