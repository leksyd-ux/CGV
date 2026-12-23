-- Normal delivery no longer requires a pre-booked 2-hour slot.
ALTER TABLE "SubOrder"
  ALTER COLUMN "windowId" DROP NOT NULL,
  ALTER COLUMN "scheduledDate" DROP NOT NULL;
