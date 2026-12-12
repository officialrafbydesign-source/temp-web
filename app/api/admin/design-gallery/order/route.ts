import { prisma } from "@/lib/prisma";
import { authorizeAdminApi } from "@/lib/adminApi";
import { galleryOrderKey, galleryOrderState, parseGalleryOrder } from "@/lib/galleryOrder";
import { galleryFailure, GalleryRequestError, readGalleryRequest } from "@/lib/designGalleryRequests";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    const auth = await authorizeAdminApi(); if (!auth.authorized) return auth.response;
    const input = await readGalleryRequest(req, 262144);
    let order; try { order = parseGalleryOrder(input.order); } catch (error) { throw new GalleryRequestError(error instanceof Error ? error.message : "Check the gallery order."); }
    if (input.expectedUpdatedAt !== null && (typeof input.expectedUpdatedAt !== "string" || !Number.isFinite(Date.parse(input.expectedUpdatedAt)))) throw new GalleryRequestError("Reload before saving the gallery order.");
    const fields = { key: galleryOrderKey, title: "Gallery display order", description: JSON.stringify(order), projectType: "unspecified" };
    const saved = await prisma.$transaction(async tx => {
      if (input.expectedUpdatedAt === null) return tx.designGalleryContent.create({ data: fields });
      const result = await tx.designGalleryContent.updateMany({ where: { key: galleryOrderKey, updatedAt: new Date(input.expectedUpdatedAt as string) }, data: fields });
      if (result.count !== 1) throw new GalleryRequestError("The gallery order changed in another window. Your draft is kept; reload before saving again.",409);
      return tx.designGalleryContent.findUnique({ where: { key: galleryOrderKey } });
    });
    return Response.json({ order: galleryOrderState(saved) }, { headers: { "Cache-Control":"private, no-store" } });
  } catch (error) {
    if(error && typeof error === "object" && "code" in error && error.code === "P2002") return galleryFailure(new GalleryRequestError("The gallery order changed in another window. Your draft is kept; reload before saving again.",409));
    return galleryFailure(error);
  }
}
