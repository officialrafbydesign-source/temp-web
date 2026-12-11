export const clothingRanges = [
  { slug: "originals", name: "Originals", code: "OR" },
  { slug: "state-of-mind", name: "State of Mind", code: "SM" },
  { slug: "4-elements", name: "4 Elements", code: "4E" },
  { slug: "keepit100", name: "#KeepIt100", code: "KH" },
  { slug: "other", name: "Other", code: "OTH" },
] as const;

export function normaliseClothingRange(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const range = value.trim().toLowerCase();
  // Older accessories assignments remain reachable under Other until saved.
  if (range === "accessories-merch") return "other";
  return clothingRanges.some(item => item.slug === range) ? range : null;
}
