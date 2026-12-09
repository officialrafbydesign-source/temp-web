import { prisma } from "@/lib/prisma";
import { authorizeAdminApi } from "@/lib/adminApi";
import { parseGalleryCaption } from "@/lib/designGallery";
import { galleryFailure, GalleryRequestError, readGalleryRequest } from "@/lib/designGalleryRequests";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    const auth = await authorizeAdminApi(); if (!auth.authorized) return auth.response;
    const input = await readGalleryRequest(req);
    let data; try { data = parseGalleryCaption(input); } catch (error) { throw new GalleryRequestError(error instanceof Error ? error.message : "Check the caption fields."); }
    const { updatedAt: unused, ...fields } = data;
    if (input.expectedUpdatedAt !== null && (typeof input.expectedUpdatedAt !== "string" || !Number.isFinite(Date.parse(input.expectedUpdatedAt)))) throw new GalleryRequestError("Reload the gallery before saving.");
    const caption = await prisma.$transaction(async tx => {
      if (input.expectedUpdatedAt === null) return tx.designGalleryContent.create({ data: fields });
      const result = await tx.designGalleryContent.updateMany({ where: { key: fields.key, updatedAt: new Date(input.expectedUpdatedAt as string) }, data: fields });
      if (result.count !== 1) throw new GalleryRequestError("This caption changed in another window. Reload before saving.", 409);
      return tx.designGalleryContent.findUnique({ where: { key: fields.key } });
    });
    return Response.json({ caption }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return galleryFailure(error); }
}
