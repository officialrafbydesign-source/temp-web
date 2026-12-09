ALTER TABLE "public"."Product" ADD COLUMN IF NOT EXISTS "preorderDepositPence" INTEGER;
-- raf:statement
CREATE TABLE IF NOT EXISTS "public"."ClothingPreorder" (
 "orderId" TEXT NOT NULL, "requestId" TEXT NOT NULL, "productId" TEXT NOT NULL, "variantId" TEXT NOT NULL,
 "quantity" INTEGER NOT NULL, "depositAmount" INTEGER NOT NULL, "deliveryAmount" INTEGER NOT NULL, "deliveryInformation" TEXT NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'pending_deposit', "depositSessionId" TEXT, "balanceSessionId" TEXT, "balanceVersion" INTEGER NOT NULL DEFAULT 0,
 "depositPaidAt" TIMESTAMP(3), "balancePaidAt" TIMESTAMP(3), "readyAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "ClothingPreorder_pkey" PRIMARY KEY ("orderId"),
 CONSTRAINT "ClothingPreorder_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "ClothingPreorder_amounts_check" CHECK ("quantity" > 0 AND "quantity" <= 20 AND "depositAmount" > 0 AND "deliveryAmount" >= 0)
);
-- raf:statement
CREATE UNIQUE INDEX IF NOT EXISTS "ClothingPreorder_requestId_key" ON "public"."ClothingPreorder"("requestId");
-- raf:statement
CREATE UNIQUE INDEX IF NOT EXISTS "ClothingPreorder_depositSessionId_key" ON "public"."ClothingPreorder"("depositSessionId");
-- raf:statement
CREATE UNIQUE INDEX IF NOT EXISTS "ClothingPreorder_balanceSessionId_key" ON "public"."ClothingPreorder"("balanceSessionId");
-- raf:statement
CREATE INDEX IF NOT EXISTS "ClothingPreorder_productId_status_idx" ON "public"."ClothingPreorder"("productId", "status");
-- raf:statement
ALTER TABLE "public"."ClothingPreorder" ENABLE ROW LEVEL SECURITY;
-- raf:statement
DO $raf_preorders$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON TABLE "public"."ClothingPreorder" FROM anon; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON TABLE "public"."ClothingPreorder" FROM authenticated; END IF;
END;
$raf_preorders$;
