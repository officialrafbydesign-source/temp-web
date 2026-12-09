CREATE TABLE IF NOT EXISTS public."NewsPost" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "excerpt" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'Site updates',
  "coverUrl" TEXT,
  "relatedUrl" TEXT,
  "relatedLabel" TEXT,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "NewsPost_pkey" PRIMARY KEY ("id")
);
-- raf:statement
CREATE UNIQUE INDEX IF NOT EXISTS "NewsPost_slug_key" ON public."NewsPost"("slug");
-- raf:statement
CREATE INDEX IF NOT EXISTS "NewsPost_isPublished_publishedAt_idx" ON public."NewsPost"("isPublished", "publishedAt");
-- raf:statement
ALTER TABLE public."NewsPost" ENABLE ROW LEVEL SECURITY;
-- raf:statement
REVOKE ALL ON public."NewsPost" FROM PUBLIC;
-- raf:statement
DO $raf_news_roles$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON public."NewsPost" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON public."NewsPost" FROM authenticated;
  END IF;
END;
$raf_news_roles$;
