import { clothingPreorderAudience } from "@/lib/clothingPreorders";
import { clothingRanges, normaliseClothingRange } from "@/lib/clothingRanges";
export const CLOTHING_RANGES = clothingRanges;
export type ClothingVariant = { id: string; size: string; color: string; stock: number; sku?: string | null };
export type ClothingItem = { id: string; name: string; brand?: string | null; range?: string | null; category?: string | null; description?: string | null; deliveryInformation?: string | null; preorderDepositPence?: number | null; price: number; salePrice?: number | null; imageUrls?: string[]; imageUrl?: string | null; image?: string | null; variants?: ClothingVariant[]; isPublished?: boolean; deletedAt?: string | null; tags?: string[]; sku?: string | null };
export const clothingPrice = (value: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(value);
export function clothingStock(product: ClothingItem): number | null { if (clothingPreorderAudience(product.tags)) return null; return product.variants?.length ? product.variants.reduce((sum, row) => sum + Math.max(0, Number(row.stock) || 0), 0) : null; }
export function clothingImages(product: ClothingItem): string[] { return [...new Set([...(product.imageUrls || []), product.imageUrl, product.image].filter((value): value is string => typeof value === "string" && /^https?:\/\//i.test(value.trim())).map(value => value.trim()))]; }
export function clothingAmount(product: ClothingItem) { const sale = product.salePrice; return typeof sale === "number" && sale >= 0 && sale < product.price ? sale : product.price; }
export function filterClothing(products: ClothingItem[], filters: { range: string; category: string; query: string; inStock: boolean; sort: string }) {
  const query = filters.query.trim().toLowerCase();
  const result = products.filter(product => product.isPublished !== false && !product.deletedAt && (filters.range === "all" || normaliseClothingRange(product.range) === filters.range) && (filters.category === "all" || product.category === filters.category) && (!filters.inStock || (clothingStock(product) ?? 0) > 0) && (!query || [product.name, product.description, product.category, ...(product.tags || [])].some(value => value?.toLowerCase().includes(query))));
  if (filters.sort === "price-low") result.sort((a,b) => clothingAmount(a) - clothingAmount(b));
  if (filters.sort === "price-high") result.sort((a,b) => clothingAmount(b) - clothingAmount(a));
  return result;
}
