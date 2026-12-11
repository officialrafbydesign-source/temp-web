import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { authorizeAdminApi } from "@/lib/adminApi";
import { GalleryRequestError, readGalleryRequest } from "@/lib/designGalleryRequests";
import { clothingImageFolder, clothingImageFormats, clothingImageMaxBytes, parseClothingImageUpload } from "@/lib/clothingImageUpload";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    const auth = await authorizeAdminApi();
    if (!auth.authorized) return auth.response;
    const input = await readGalleryRequest(req);
    try { parseClothingImageUpload(input); }
    catch (error) { throw new GalleryRequestError(error instanceof Error ? error.message : "Check the selected clothing image."); }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !secret) throw new GalleryRequestError("Cloudinary image uploads are not configured on this website.", 503);
    const publicId = `raf-clothing-${randomUUID()}`;
    const params = { timestamp: String(Math.floor(Date.now() / 1000)), folder: clothingImageFolder, public_id: publicId, overwrite: "false", allowed_formats: clothingImageFormats.join(","), tags: "raf-clothing", type: "upload" };
    return Response.json({ cloudName, uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, apiKey, signature: cloudinary.utils.api_sign_request(params, secret), params, folder: clothingImageFolder, publicId: `${clothingImageFolder}/${publicId}`, maximumBytes: clothingImageMaxBytes }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const known = error instanceof GalleryRequestError;
    if (!known) console.error("Clothing image signing failed:", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ error: known ? error.message.replace(/gallery update/gi, "image upload request") : "The image upload could not be started. Try again shortly." }, { status: known ? error.status : 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
