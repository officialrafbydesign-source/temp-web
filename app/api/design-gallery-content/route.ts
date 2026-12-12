import { galleryOrderKey, galleryOrderState } from "@/lib/galleryOrder";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const [captions, orderRow] = await Promise.all([prisma.designGalleryContent.findMany({ where: { key: { not: galleryOrderKey } }, take: 2000, orderBy: { key: "asc" }, select: { key: true, title: true, description: true, projectType: true, updatedAt: true } }), prisma.designGalleryContent.findUnique({ where: { key: galleryOrderKey }, select: { description: true, updatedAt: true } })]);
    return Response.json({ captions, order: galleryOrderState(orderRow) }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Gallery captions are temporarily unavailable." }, { status: 503 }); }
}
