import { clothingRanges, normaliseClothingRange } from "@/lib/clothingRanges";
export const clothingRangeCodes: Record<string, string> = Object.fromEntries(clothingRanges.map(range => [range.slug, range.code]));
export const clothingTypeCodes: Record<string, string> = { tshirt: "T", jumper: "J", hoodie: "HD", hat: "H", beanie: "H", cap: "CAP", sticker: "ST", keyring: "KR", canvas: "CV", poster: "P", magnet: "MG", accessory: "A" };
const colourCodes: Record<string, string> = { navy: "NA", black: "BK", white: "WH", blue: "BL", red: "RE", green: "GN", grey: "GY", gray: "GY", yellow: "YE", orange: "OR", purple: "PU", pink: "PI", brown: "BR", beige: "BE", cream: "CR", burgundy: "BU", gold: "GD", silver: "SI", natural: "NT" };
export type ClothingSkuConfig = { enabled: boolean; rangeCode: string; designColours: number | null; typeCode: string; designCode: string; sizeSuffix: boolean; colourCodes: Record<string, string> };
export const isHipHopBrand = (brand: unknown) => typeof brand === "string" && /^hiphop(?:100)?$/.test(brand.toLowerCase().replace(/[^a-z0-9]/g, ""));
const word = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
export const clothingColourCode = (colour: string) => Object.hasOwn(colourCodes, word(colour)) ? colourCodes[word(colour)] : "";
export function newClothingSkuConfig(range = "originals", category = "T-Shirt"): ClothingSkuConfig {
  return { enabled: true, rangeCode: clothingRangeCodes[normaliseClothingRange(range) || ""] || "", designColours: null, typeCode: clothingTypeCodes[category.toLowerCase().replace(/[^a-z]/g, "")] || "", designCode: "", sizeSuffix: true, colourCodes: {} };
}
export function parseClothingSkuConfig(value: unknown): ClothingSkuConfig | null {
  if (value === undefined || value === null) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Check the automatic SKU settings.");
  const data = value as Record<string, unknown>;
  if (typeof data.enabled !== "boolean" || typeof data.sizeSuffix !== "boolean") throw new Error("Check the automatic SKU settings.");
  const code = (input: unknown, optional = false) => {
    if (typeof input !== "string" || !new RegExp(optional ? "^[A-Z0-9]{0,12}$" : "^[A-Z0-9]{1,12}$").test(input.trim().toUpperCase())) throw new Error("SKU abbreviations must use 1–12 letters or numbers.");
    return input.trim().toUpperCase();
  };
  const colours = data.designColours === null || data.designColours === "" ? null : Number(data.designColours);
  if (colours !== null && (!Number.isInteger(colours) || colours < 1 || colours > 12)) throw new Error("Enter the number of colours in the design, from 1 to 12.");
  if (data.enabled && colours === null) throw new Error("Choose the number of colours in the design before generating SKUs.");
  if (!data.colourCodes || typeof data.colourCodes !== "object" || Array.isArray(data.colourCodes) || Object.keys(data.colourCodes).length > 100) throw new Error("Check the garment colour codes.");
  const overrides: Record<string, string> = Object.create(null);
  for (const [colour, raw] of Object.entries(data.colourCodes)) {
    if (!colour.trim() || colour.length > 100) throw new Error("Check the garment colour names.");
    overrides[word(colour)] = code(raw);
  }
  return { enabled: data.enabled, rangeCode: code(data.rangeCode, !data.enabled), designColours: colours, typeCode: code(data.typeCode, !data.enabled), designCode: code(data.designCode, true), sizeSuffix: data.sizeSuffix, colourCodes: overrides };
}
export function generateClothingSkus<T extends { size: string; color: string; sku?: string | null }>(brand: unknown, config: ClothingSkuConfig, variants: readonly T[]) {
  if (!isHipHopBrand(brand)) throw new Error("Automatic HH SKUs apply to HipHop100 products. Use manual SKUs for other brands.");
  const checked = parseClothingSkuConfig(config)!;
  const base = ["HH", checked.rangeCode, `${checked.designColours}C`, checked.typeCode, checked.designCode].filter(Boolean).join("-");
  const colourNames = new Map<string, string>();
  const generated = variants.map(variant => {
    const colour = word(variant.color), colourCode = checked.colourCodes[colour] || clothingColourCode(variant.color);
    if (!colourCode) throw new Error(`Enter a colour abbreviation for ${variant.color || "each garment colour"}.`);
    if (colourNames.has(colourCode) && colourNames.get(colourCode) !== colour) throw new Error(`Different garment colours use ${colourCode}. Give them separate colour abbreviations.`);
    colourNames.set(colourCode, colour);
    const rawSize = variant.size.trim();
    const oneSize = !rawSize || /^(?:one[ -]?size(?: fits all)?|os|osfa|o\/s|n\/?a)$/i.test(rawSize);
    const size = !oneSize && checked.sizeSuffix ? rawSize.toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
    if (!oneSize && checked.sizeSuffix && (!size || size.length > 16)) throw new Error("Check the size abbreviation for this variant.");
    return { ...variant, sku: [base, colourCode, size].filter(Boolean).join("-") };
  });
  const distinct = [...new Set(generated.map(row => row.sku))];
  if (checked.sizeSuffix && distinct.length !== generated.length) throw new Error("Two variants generate the same SKU. Check their sizes and colour abbreviations.");
  return { sku: distinct.length === 1 ? distinct[0] : base, variants: generated };
}
