ALTER TABLE "Product"
ADD COLUMN "compareAtPrice" DECIMAL(12,2),
ADD COLUMN "maxQuantityPerOrder" INTEGER,
ADD COLUMN "highlightAsBestSeller" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "showUrgencyBar" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "urgencyThreshold" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN "shippingOrigin" TEXT,
ADD COLUMN "deliveryEstimate" TEXT,
ADD COLUMN "promoText" TEXT,
ADD COLUMN "promoCode" TEXT;
