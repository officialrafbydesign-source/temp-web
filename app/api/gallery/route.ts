import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { galleryResource, galleryUploadTag } from "@/lib/galleryUpload";
export const dynamic = "force-dynamic";
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});
export async function GET() {
  try {
    // Retain the existing gallery folders and discover uploads explicitly tagged by this admin control.
    const results = await cloudinary.search
      .expression(`(folder:design/gallery/* OR tags=${galleryUploadTag}) AND resource_type:image AND type:upload`)
      .with_field("context")
      .sort_by("created_at", "desc")
      .max_results(500)
      .execute();
    if (!Array.isArray(results.resources)) throw new Error("Invalid gallery response");
    return NextResponse.json({ images: results.resources.map(galleryResource) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Failed to fetch gallery images" }, { status: 503 });
  }
}
