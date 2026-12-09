export const galleryUploadFolder = "Gallery Pics";
export const galleryUploadTag = "raf-design-gallery";
export const galleryUploadMaxBytes = 10_000_000;
export const galleryUploadFormats = ["jpg", "jpeg", "png", "webp", "gif", "svg", "avif"] as const;
export const galleryUploadCategories = ["Logo Design", "2D Character / Mascot", "Flyers", "Brochures / Menus", "Music Cover Design", "Business Card", "GIF Design", "Social Media Design"] as const;
export type GalleryUploadCategory = typeof galleryUploadCategories[number];

export function parseGalleryUpload(input: Record<string, unknown>) {
  if (input.folder !== undefined && input.folder !== galleryUploadFolder) throw new Error("Uploads go to Gallery Pics. Choose a gallery category instead of changing the folder.");
  if (typeof input.fileName !== "string" || !input.fileName.trim() || input.fileName.length > 240) throw new Error("Choose an image file.");
  const extension = input.fileName.split(".").pop()?.toLowerCase();
  if (!galleryUploadFormats.some(format => format === extension)) throw new Error("Choose a JPG, PNG, WebP, GIF, SVG or AVIF image.");
  if (!Number.isSafeInteger(input.bytes) || Number(input.bytes) <= 0 || Number(input.bytes) > galleryUploadMaxBytes) throw new Error("Choose an image no larger than 10 MB.");
  if (!galleryUploadCategories.includes(input.category as GalleryUploadCategory)) throw new Error("Choose a gallery category.");
  const suggested = input.fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  const title = (typeof input.title === "string" ? input.title : suggested).replace(/[\r\n\x00]/g, " ").trim();
  if (!title || title.length > 200) throw new Error("Use an image title of 1 to 200 characters.");
  return { fileName: input.fileName, bytes: Number(input.bytes), title, category: input.category as GalleryUploadCategory };
}

export function galleryUploadContext(category: GalleryUploadCategory, title: string) {
  const escape = (value: string) => value.replace(/\\/g, "\\\\").replace(/=/g, "\\=").replace(/\|/g, "\\|");
  return `raf_gallery_category=${escape(category)}|raf_gallery_title=${escape(title)}`;
}

export function galleryResource(resource: Record<string, any>) {
  const context = resource.context?.custom || resource.context || {};
  const folder = resource.asset_folder || resource.folder || "";
  const fallback = folder.split("/").filter(Boolean).pop() || "general";
  return { publicId: resource.public_id, url: resource.secure_url, format: resource.format, width: resource.width, height: resource.height, createdAt: resource.created_at, category: galleryUploadCategories.includes(context.raf_gallery_category) ? context.raf_gallery_category : fallback, managedUpload: galleryUploadCategories.includes(context.raf_gallery_category), title: typeof context.raf_gallery_title === "string" ? context.raf_gallery_title.slice(0, 200) : undefined };
}
