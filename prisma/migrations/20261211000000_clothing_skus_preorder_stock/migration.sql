ALTER TABLE "public"."Product" ADD COLUMN IF NOT EXISTS "skuConfig" JSONB;
-- raf:statement
ALTER TABLE "public"."ClothingPreorder" ADD COLUMN IF NOT EXISTS "stockReserved" BOOLEAN NOT NULL DEFAULT true;
