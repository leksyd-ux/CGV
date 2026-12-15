-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'WORKER';
ALTER TYPE "Role" ADD VALUE 'SUPERVISOR';

-- AlterTable
ALTER TABLE "CartItem" ADD COLUMN     "portionId" UUID;

-- AlterTable
ALTER TABLE "SubOrderItem" ADD COLUMN     "portionId" UUID;

-- CreateTable
CREATE TABLE "DishPortion" (
    "id" UUID NOT NULL,
    "dishId" UUID NOT NULL,
    "label" VARCHAR(50) NOT NULL,
    "priceKobo" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DishPortion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DishPortion_dishId_isActive_idx" ON "DishPortion"("dishId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "DishPortion_dishId_label_key" ON "DishPortion"("dishId", "label");

-- CreateIndex
CREATE INDEX "CartItem_portionId_idx" ON "CartItem"("portionId");

-- CreateIndex
CREATE INDEX "SubOrderItem_portionId_idx" ON "SubOrderItem"("portionId");

-- AddForeignKey
ALTER TABLE "DishPortion" ADD CONSTRAINT "DishPortion_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_portionId_fkey" FOREIGN KEY ("portionId") REFERENCES "DishPortion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubOrderItem" ADD CONSTRAINT "SubOrderItem_portionId_fkey" FOREIGN KEY ("portionId") REFERENCES "DishPortion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill admin-defined portions from the legacy 1 kg / 2 kg dish prices.
INSERT INTO "DishPortion" ("id", "dishId", "label", "priceKobo", "sortOrder", "updatedAt")
SELECT gen_random_uuid(), "id", '1 kg', "price1KgKobo", 0, CURRENT_TIMESTAMP
FROM "Dish"
ON CONFLICT ("dishId", "label") DO NOTHING;

INSERT INTO "DishPortion" ("id", "dishId", "label", "priceKobo", "sortOrder", "updatedAt")
SELECT gen_random_uuid(), "id", '2 kg', "price2KgKobo", 1, CURRENT_TIMESTAMP
FROM "Dish"
ON CONFLICT ("dishId", "label") DO NOTHING;

UPDATE "CartItem" AS ci
SET "portionId" = dp."id"
FROM "DishPortion" AS dp
WHERE ci."dishId" = dp."dishId"
  AND ci."portionSize" IS NOT NULL
  AND dp."label" = CASE ci."portionSize"
    WHEN 'KG_1' THEN '1 kg'
    WHEN 'KG_2' THEN '2 kg'
  END;

UPDATE "SubOrderItem" AS si
SET "portionId" = dp."id"
FROM "DishPortion" AS dp
WHERE si."dishId" = dp."dishId"
  AND si."portionSize" IS NOT NULL
  AND dp."label" = CASE si."portionSize"
    WHEN 'KG_1' THEN '1 kg'
    WHEN 'KG_2' THEN '2 kg'
  END;

ALTER TABLE "DishPortion"
  ADD CONSTRAINT "DishPortion_priceKobo_nonnegative" CHECK ("priceKobo" >= 0);
