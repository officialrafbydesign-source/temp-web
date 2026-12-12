export const clothingImageFolder = "website assets/Clothing Images";
export const clothingImageMaxBytes = 10_000_000;
export const clothingImageMaxFiles = 10;
export const clothingImageFormats = ["jpg", "jpeg", "png", "webp", "gif", "avif"] as const;

export function parseClothingImageUpload(input: Record<string, unknown>) {
  if (input.folder !== undefined && input.folder !== clothingImageFolder) throw Error(`Clothing images upload to ${clothingImageFolder}.`);
  if (typeof input.fileName !== "string" || !input.fileName.trim() || input.fileName.length > 240 || /[\\/\x00-\x1f]/.test(input.fileName)) throw Error("Choose a clothing image file.");
  const extension = input.fileName.split(".").pop()?.toLowerCase();
  if (!clothingImageFormats.some(format => format === extension)) throw Error("Choose JPG, PNG, WebP, GIF or AVIF images.");
  if (!Number.isSafeInteger(input.bytes) || Number(input.bytes) < 1 || Number(input.bytes) > clothingImageMaxBytes) throw Error("Each clothing image must be no larger than 10 MB.");
  return { fileName: input.fileName, bytes: Number(input.bytes) };
}

export type ClothingImageInstructions = { uploadUrl: string; apiKey: string; signature: string; params: Record<string, string>; folder: string; publicId: string; cloudName: string };
export function clothingImageInstructions(value: unknown): ClothingImageInstructions {
  const data = value as ClothingImageInstructions;
  if (!data || typeof data !== "object" || data.folder !== clothingImageFolder || typeof data.cloudName !== "string" || !/^[a-z0-9_-]+$/i.test(data.cloudName) || data.uploadUrl !== `https://api.cloudinary.com/v1_1/${encodeURIComponent(data.cloudName)}/image/upload` || typeof data.apiKey !== "string" || !data.apiKey || typeof data.signature !== "string" || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(data.signature)) throw Error("The image upload instructions could not be confirmed.");
  const params = data.params;
  if (!params || params.folder !== clothingImageFolder || typeof params.public_id !== "string" || !/^raf-clothing-[a-f0-9-]{36}$/i.test(params.public_id) || data.publicId !== `${clothingImageFolder}/${params.public_id}` || params.overwrite !== "false" || params.type !== "upload" || params.allowed_formats !== clothingImageFormats.join(",") || !/^\d{10}$/.test(params.timestamp)) throw Error("The clothing image destination could not be confirmed.");
  return data;
}

export function confirmClothingImageUpload(instructions: ClothingImageInstructions, value: unknown): string {
  const data = value as Record<string, unknown>;
  const invalid = () => Error(`The uploaded image could not be confirmed. Check ${clothingImageFolder} in Cloudinary before trying again.`);
  if (!data || data.resource_type !== "image" || data.type !== "upload" || data.public_id !== instructions.publicId || typeof data.format !== "string" || !clothingImageFormats.some(format => format === data.format) || !Number.isSafeInteger(data.bytes) || Number(data.bytes) < 1 || Number(data.bytes) > clothingImageMaxBytes || typeof data.secure_url !== "string") throw invalid();
  for (const field of ["asset_folder", "folder"]) if (typeof data[field] === "string" && data[field].toLowerCase() !== clothingImageFolder.toLowerCase()) throw invalid();
  try {
    const url = new URL(data.secure_url);
    if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com" || url.username || url.password || url.search || !decodeURIComponent(url.pathname).startsWith(`/${instructions.cloudName}/image/upload/`) || !decodeURIComponent(url.pathname).endsWith(`/${instructions.publicId}.${data.format}`)) throw invalid();
    return url.href;
  } catch { throw invalid(); }
}

export function appendClothingImageUrls(current: string, urls: readonly string[]) {
  return [...new Set([...current.split(",").map(value => value.trim()).filter(Boolean), ...urls])].join(", ");
}

export function removeClothingImageUrl(current: string, index: number) {
  const images = current.split(",").map(value => value.trim()).filter(Boolean);
  if (!Number.isInteger(index) || index < 0 || index >= images.length) return current;
  return images.filter((_, position) => position !== index).join(", ");
}

export function moveClothingImageUrl(current: string, from: number, to: number) {
  const images=current.split(",").map(value=>value.trim()).filter(Boolean);
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=images.length||to>=images.length)return current;
  const [image]=images.splice(from,1);images.splice(to,0,image);return images.join(", ");
}
