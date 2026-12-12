import { galleryImageKey, type GallerySection } from "@/lib/designGallery";
export const galleryOrderKey = "settings:gallery-order";
export type GalleryOrder = { sections: string[]; images: Record<string, string[]> };
export type GalleryOrderState = { value: GalleryOrder; updatedAt: string | null };
export const emptyGalleryOrder = (): GalleryOrder => ({ sections: [], images: {} });
export function parseGalleryOrder(value: unknown): GalleryOrder {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("Check the gallery order.");
  const data = value as Record<string, unknown>;
  const strings = (input: unknown, maximum: number, key = false): string[] => {
    if (!Array.isArray(input) || input.length > maximum || input.some(item => typeof item !== "string" || !item.trim() || item.length > (key ? 2000 : 200) || (key && !/^(image:|cloudinary:).+/.test(item))) || new Set(input).size !== input.length) throw Error("Supply each gallery design or category once in its order.");
    return input as string[];
  };
  const sections = strings(data.sections, 100);
  if (!data.images || typeof data.images !== "object" || Array.isArray(data.images) || Object.keys(data.images).length > 100) throw Error("Check the gallery category orders.");
  const images: Record<string, string[]> = Object.create(null); let total = 0;
  for (const [service, ids] of Object.entries(data.images)) {
    if (!sections.includes(service)) throw Error("The image order must belong to a listed gallery category.");
    images[service] = strings(ids, 2000, true); total += images[service].length;
  }
  if (total > 2000) throw Error("The gallery order has too many designs.");
  return { sections: [...sections], images };
}
export function galleryOrderState(row: { description: string; updatedAt: Date | string } | null): GalleryOrderState {
  if (row) try { return { value: parseGalleryOrder(JSON.parse(row.description)), updatedAt: new Date(row.updatedAt).toISOString() }; } catch { /* Public gallery retains its source order if stored ordering is unavailable. */ }
  return { value: emptyGalleryOrder(), updatedAt: row ? new Date(row.updatedAt).toISOString() : null };
}
function rank<T>(rows: readonly T[], ids: readonly string[], key: (row: T) => string): T[] {
  const positions = new Map(ids.map((id, index) => [id, index]));
  return rows.map((row,index)=>({row,index})).sort((a,b)=>(positions.get(key(a.row)) ?? Number.MAX_SAFE_INTEGER)-(positions.get(key(b.row)) ?? Number.MAX_SAFE_INTEGER)||a.index-b.index).map(item=>item.row);
}
export function applyGalleryOrder(sections: readonly GallerySection[], order: GalleryOrder): GallerySection[] {
  return rank(sections, order.sections, section=>section.service).map(section=>({ ...section, images: rank(section.images, Object.hasOwn(order.images, section.service) ? order.images[section.service] : [], galleryImageKey) }));
}
export function captureGalleryOrder(sections: readonly GallerySection[]): GalleryOrder {
  return { sections: sections.map(section=>section.service), images: Object.fromEntries(sections.map(section=>[section.service,section.images.map(galleryImageKey)])) };
}
export function moveGalleryItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length) return [...items];
  const next=[...items], [item]=next.splice(from,1);next.splice(to,0,item);return next;
}
