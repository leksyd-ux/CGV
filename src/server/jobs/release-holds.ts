import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";
import { releaseWindowCapacity } from "@/server/db/delivery-repository";

/**
 * R12, MON-24: expire PENDING_PAYMENT orders whose 15-minute hold has passed
 * and return their reserved window slots. A confirmed order is never touched.
 */
export async function releaseExpiredHolds(
  now = new Date(),
  limit = 100,
): Promise<number> {
  const expired = await db.order.findMany({
    where: {
      status: "PENDING_PAYMENT",
      holdExpiresAt: { lt: now },
    },
    select: { id: true },
    take: limit,
  });

  let released = 0;

  for (const order of expired) {
    const didRelease = await db.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: {
          id: order.id,
          status: "PENDING_PAYMENT",
          holdExpiresAt: { lt: now },
        },
        data: { status: "EXPIRED" },
      });
      if (updated.count !== 1) return false;

      const subOrders = await tx.subOrder.findMany({
        where: { orderId: order.id },
        select: { windowId: true, scheduledDate: true },
      });

      // The customer buys one slot for the whole order; release it once.
      const seen = new Set<string>();
      for (const subOrder of subOrders) {
        const key = `${subOrder.windowId}|${subOrder.scheduledDate.toISOString()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        await releaseWindowCapacity(tx, {
          windowId: subOrder.windowId,
          date: subOrder.scheduledDate,
        });
      }

      await writeAudit(
        {
          actorType: "SYSTEM",
          action: "ORDER_HOLD_EXPIRED",
          targetType: "Order",
          targetId: order.id,
        },
        tx,
      );

      return true;
    });

    if (didRelease) released += 1;
  }

  return released;
}
