CREATE TABLE IF NOT EXISTS public."DesignGalleryContent" (
 "key" TEXT NOT NULL,
 "title" TEXT NOT NULL DEFAULT '',
 "description" TEXT NOT NULL DEFAULT '',
 "projectType" TEXT NOT NULL DEFAULT 'unspecified',
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "DesignGalleryContent_pkey" PRIMARY KEY ("key")
);
-- raf:statement
ALTER TABLE public."DesignGalleryContent" ENABLE ROW LEVEL SECURITY;
-- raf:statement
REVOKE ALL ON TABLE public."DesignGalleryContent" FROM PUBLIC;
-- raf:statement
DO $gallery_roles$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE 'REVOKE ALL ON TABLE public."DesignGalleryContent" FROM anon'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE 'REVOKE ALL ON TABLE public."DesignGalleryContent" FROM authenticated'; END IF;
END; $gallery_roles$;
