-- Optional presentation fields and a download preference; existing rights and URLs stay intact.
ALTER TABLE "Song" ADD COLUMN IF NOT EXISTS "promoVideoUrl" TEXT;
ALTER TABLE "Song" ADD COLUMN IF NOT EXISTS "coverUrl" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "preferredFormat" TEXT;
