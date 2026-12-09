import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const captions = await prisma.designGalleryContent.findMany({ take: 2000, orderBy: { key: "asc" }, select: { key: true, title: true, description: true, projectType: true, updatedAt: true } });
    return Response.json({ captions }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Gallery captions are temporarily unavailable." }, { status: 503 }); }
}
