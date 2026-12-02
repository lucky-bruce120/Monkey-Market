-- Product-linked customer/seller chat context.
-- Uses IF NOT EXISTS so it can be applied to an existing deployment that was
-- originally created with `prisma db push` (no prior migration history).

ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "productId" TEXT;
ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "sellerId" TEXT;

CREATE INDEX IF NOT EXISTS "Message_productId_idx" ON "Message"("productId");
CREATE INDEX IF NOT EXISTS "Message_sellerId_idx" ON "Message"("sellerId");
