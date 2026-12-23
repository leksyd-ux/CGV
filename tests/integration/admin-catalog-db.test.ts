import { randomUUID } from "crypto";
import { afterEach, describe, expect, it } from "vitest";
import { createDishWithPortions } from "@/server/db/admin-catalog-repository";
import { db } from "@/server/db/client";

const createdUserIds: string[] = [];
const createdDishIds: string[] = [];

describe("R19, R27 admin catalog persistence", () => {
  afterEach(async () => {
    await db.auditLog.deleteMany({
      where: { targetId: { in: createdDishIds } },
    });
    await db.aiJob.deleteMany({
      where: { itemId: { in: createdDishIds } },
    });
    await db.dish.deleteMany({ where: { id: { in: createdDishIds } } });
    await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
    createdUserIds.length = 0;
    createdDishIds.length = 0;
  });

  it("R19, R27 queues AI work and audits the admin save", async () => {
    const actor = await db.user.create({
      data: {
        displayId: randomUUID().replace(/-/g, "").slice(0, 12),
        supabaseUid: randomUUID(),
        email: `admin-${randomUUID()}@example.com`,
      },
      select: { id: true },
    });
    createdUserIds.push(actor.id);

    const dish = await createDishWithPortions(
      {
        name: `Admin stew ${randomUUID()}`,
        description: "A test dish created through the admin repository.",
        ingredients: "Test ingredients",
        isPublished: true,
        isSoldOut: false,
        portions: [
          { label: "1 L", priceKobo: 1_000_000, sortOrder: 0 },
          { label: "2.5 L", priceKobo: 2_500_000, sortOrder: 1 },
        ],
      },
      actor.id,
    );
    createdDishIds.push(dish.id);

    const audit = await db.auditLog.findFirst({
      where: {
        action: "CATALOG_DISH_CREATED",
        targetId: dish.id,
        actorId: actor.id,
      },
      select: { targetType: true, afterJson: true },
    });
    expect(audit?.targetType).toBe("Dish");
    expect(audit?.afterJson).toMatchObject({
      name: expect.stringContaining("Admin stew"),
      isPublished: true,
    });

    const job = await db.aiJob.findFirst({
      where: { itemType: "DISH", itemId: dish.id },
      select: { status: true },
    });
    expect(job?.status).toBe("PENDING");
  });
});
