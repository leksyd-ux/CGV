-- Additive migration for Complaint Flow & Summary Agent (C2).
-- Follows 3-step backfill pattern: add nullable, backfill CSPRNG values, set NOT NULL.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User: displayId (customer-facing Customer ID, D-C7) and isComplaintHandler (D-C8)
ALTER TABLE "User"
  ADD COLUMN "displayId" VARCHAR(12),
  ADD COLUMN "isComplaintHandler" BOOLEAN NOT NULL DEFAULT false;

-- Backfill any existing User rows with a 12-char cryptographically random uppercase hex ID.
UPDATE "User"
SET "displayId" = upper(encode(gen_random_bytes(6), 'hex'))
WHERE "displayId" IS NULL;

ALTER TABLE "User"
  ALTER COLUMN "displayId" SET NOT NULL;

CREATE UNIQUE INDEX "User_displayId_key" ON "User"("displayId");

-- 2. RefundClaim: referenceCode (D-C4), claimDeadlineAt (D-C2), responseDeadlineAt (D-C3), claimedById, claimedAt
ALTER TABLE "RefundClaim"
  ADD COLUMN "referenceCode" VARCHAR(12),
  ADD COLUMN "claimDeadlineAt" TIMESTAMP(3),
  ADD COLUMN "responseDeadlineAt" TIMESTAMP(3),
  ADD COLUMN "claimedById" UUID,
  ADD COLUMN "claimedAt" TIMESTAMP(3);

-- Backfill any existing RefundClaim rows safely.
UPDATE "RefundClaim"
SET
  "referenceCode" = upper(encode(gen_random_bytes(6), 'hex')),
  "claimDeadlineAt" = "submittedAt" + interval '24 hours'
WHERE "referenceCode" IS NULL OR "claimDeadlineAt" IS NULL;

ALTER TABLE "RefundClaim"
  ALTER COLUMN "referenceCode" SET NOT NULL,
  ALTER COLUMN "claimDeadlineAt" SET NOT NULL;

CREATE UNIQUE INDEX "RefundClaim_referenceCode_key" ON "RefundClaim"("referenceCode");
CREATE INDEX "RefundClaim_claimedById_claimDeadlineAt_idx" ON "RefundClaim"("claimedById", "claimDeadlineAt");

ALTER TABLE "RefundClaim"
  ADD CONSTRAINT "RefundClaim_claimedById_fkey"
  FOREIGN KEY ("claimedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
