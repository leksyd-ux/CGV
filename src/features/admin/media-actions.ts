"use server";

import type { Result } from "@/lib/result";
import { canManageCatalog } from "@/server/auth/roles";
import { getCurrentUserSession } from "@/server/auth/session";
import { uploadCatalogImage } from "@/server/storage/catalog-media";

export async function uploadCatalogImageAction(
  formData: FormData,
): Promise<Result<{ url: string }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }
  if (!canManageCatalog(user.role)) {
    return { ok: false, error: "You do not have catalog access." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "Choose an image to upload." };
  }

  return uploadCatalogImage(file);
}
