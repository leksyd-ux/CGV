-- AlterTable
ALTER TABLE "Address" ADD COLUMN     "areaId" UUID;

-- AlterTable
ALTER TABLE "Dish" ADD COLUMN     "altText" VARCHAR(300),
ADD COLUMN     "imageUrl" VARCHAR(500);

-- CreateTable
CREATE TABLE "DeliveryArea" (
    "id" UUID NOT NULL,
    "zoneId" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeliveryArea_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DeliveryArea_zoneId_idx" ON "DeliveryArea"("zoneId");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryArea_zoneId_name_key" ON "DeliveryArea"("zoneId", "name");

-- CreateIndex
CREATE INDEX "Address_areaId_idx" ON "Address"("areaId");

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "DeliveryArea"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryArea" ADD CONSTRAINT "DeliveryArea_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "DeliveryZone"("id") ON DELETE CASCADE ON UPDATE CASCADE;
