import { eraseUserData, listDeletedUserIds } from "@/server/db/privacy-repository";
import { logger } from "@/server/logger";

export async function cleanupDeletedUserData({
  now = new Date(),
  limit = 100,
}: { now?: Date; limit?: number } = {}): Promise<number> {
  const userIds = await listDeletedUserIds(limit);
  let cleaned = 0;

  for (const userId of userIds) {
    const result = await eraseUserData(userId, now);
    if (result.ok) {
      cleaned += 1;
      continue;
    }
    logger.error("privacy.cleanup_deleted_user.failed", { reason: result.error });
  }

  return cleaned;
}
