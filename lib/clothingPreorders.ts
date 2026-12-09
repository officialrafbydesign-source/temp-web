export type ClothingPreorderAudience = "adults" | "kids" | "accessories";
const preorderTags = { adults: "raf-preorder-adults", kids: "raf-preorder-kids", accessories: "raf-preorder-accessories" } as const;

export function clothingPreorderAudience(tags: unknown): ClothingPreorderAudience | null {
  if (!Array.isArray(tags)) return null;
  const keys = tags.filter((tag): tag is string => typeof tag === "string").map(tag => tag.trim().toLowerCase());
  if (keys.includes(preorderTags.accessories)) return "accessories";
  if (keys.includes(preorderTags.kids)) return "kids";
  return keys.includes(preorderTags.adults) ? "adults" : null;
}

export function setClothingPreorderAudience(tags: readonly string[], audience: ClothingPreorderAudience | ""): string[] {
  const remaining = tags.filter(tag => !Object.values(preorderTags).some(key => key === tag.trim().toLowerCase()));
  return audience ? [...remaining, preorderTags[audience]] : remaining;
}

export const PREORDER_AUDIENCES = [
  { value: "all", label: "All pre-orders" },
  { value: "adults", label: "Adults" },
  { value: "kids", label: "Kids" },
  { value: "accessories", label: "Accessories" },
] as const;
export function preorderFilter(value: unknown): ClothingPreorderAudience | "all" {
  return value === "adults" || value === "kids" || value === "accessories" ? value : "all";
}
// Undefined preserves older clients; null explicitly clears the owner's delivery copy.
export function parseDeliveryInformation(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 4000) throw new Error("Delivery information must be text, up to 4,000 characters.");
  return value.trim() || null;
}
