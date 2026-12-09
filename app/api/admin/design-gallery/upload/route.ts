import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { authorizeAdminApi } from "@/lib/adminApi";
import { galleryFailure, GalleryRequestError, readGalleryRequest } from "@/lib/designGalleryRequests";
import { galleryUploadContext, galleryUploadFolder, galleryUploadFormats, galleryUploadMaxBytes, galleryUploadTag, parseGalleryUpload } from "@/lib/galleryUpload";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    const auth = await authorizeAdminApi(); if (!auth.authorized) return auth.response;
    const input = await readGalleryRequest(req);
    let image; try { image = parseGalleryUpload(input); } catch (error) { throw new GalleryRequestError(error instanceof Error ? error.message : "Check the selected image."); }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !secret) throw new GalleryRequestError("Cloudinary image uploads are not configured on this website.", 503);
    const publicId = `raf-gallery-${randomUUID()}`;
    const params = { timestamp: String(Math.floor(Date.now() / 1000)), folder: galleryUploadFolder, public_id: publicId, overwrite: "false", allowed_formats: galleryUploadFormats.join(","), tags: galleryUploadTag, context: galleryUploadContext(image.category, image.title), type: "upload" };
    const signature = cloudinary.utils.api_sign_request(params, secret);
    return Response.json({ uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, apiKey, signature, params, folder: galleryUploadFolder, publicId: `${galleryUploadFolder}/${publicId}`, maximumBytes: galleryUploadMaxBytes, title: image.title, category: image.category }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return galleryFailure(error); }
}
