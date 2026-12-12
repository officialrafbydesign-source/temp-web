import { clothingRanges, normaliseClothingRange } from "@/lib/clothingRanges";
export const clothingRangeCodes: Record<string, string> = Object.fromEntries(clothingRanges.map(range => [range.slug, range.code]));
export const clothingTypeCodes: Record<string, string> = { tshirt: "T", jumper: "J", hoodie: "H", sweatshirt: "J", hat: "C", beanie: "C", cap: "C", sticker: "ST", keyring: "KR", canvas: "CV", poster: "P", magnet: "MG", accessory: "A" };
const colourCodes: Record<string, string> = { navy: "NA", black: "BA", white: "W", blue: "BL", red: "R", green: "G", grey: "GY", gray: "GY", yellow: "YE", orange: "OR", purple: "P", pink: "PI", brown: "BR", beige: "BE", cream: "CR", burgundy: "BU", gold: "GD", silver: "SI", natural: "NT" };
const legacyColours = { ...colourCodes, black: "BK", white: "WH", red: "RE", green: "GN", purple: "PU" };
const legacyColourCode = (colour: string) => Object.hasOwn(legacyColours, word(colour)) ? legacyColours[word(colour) as keyof typeof legacyColours] : "";
export type ClothingSkuConfig = { version?: 2; audience?: "adult" | "kids"; element?: "M" | "B" | "D" | "G"; enabled: boolean; rangeCode: string; designColours: number | null; typeCode: string; designCode: string; sizeSuffix: boolean; colourCodes: Record<string, string> };
export const isHipHopBrand = (brand: unknown) => typeof brand === "string" && /^hiphop(?:100)?$/.test(brand.toLowerCase().replace(/[^a-z0-9]/g, ""));
const word = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
export const clothingColourCode = (colour: string, legacy = false) => legacy ? legacyColourCode(colour) : Object.hasOwn(colourCodes, word(colour)) ? colourCodes[word(colour)] : "";
export function newClothingSkuConfig(range = "originals", category = "T-Shirt"): ClothingSkuConfig {
  return { version: 2, audience: "adult", enabled: true, rangeCode: clothingRangeCodes[normaliseClothingRange(range) || ""] || "", designColours: null, typeCode: clothingTypeCodes[category.toLowerCase().replace(/[^a-z]/g, "")] || "", designCode: "", sizeSuffix: true, colourCodes: {} };
}
export function parseClothingSkuConfig(value: unknown): ClothingSkuConfig | null {
  if (value === undefined || value === null) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Check the automatic SKU settings.");
  const data = value as Record<string, unknown>;
  if (typeof data.enabled !== "boolean" || typeof data.sizeSuffix !== "boolean") throw new Error("Check the automatic SKU settings.");
  if (data.version !== undefined && data.version !== 2) throw new Error("Check the SKU rule version.");
  if (data.version === 2 && data.audience !== "adult" && data.audience !== "kids") throw new Error("Choose Adult or Kids for the SKU audience.");
  const code = (input: unknown, label: string, optional = false) => {
    if (typeof input !== "string" || !new RegExp(optional ? "^[A-Z0-9]{0,12}$" : "^[A-Z0-9]{1,12}$").test(input.trim().toUpperCase())) throw new Error(`${label}: use ${optional ? "up to" : "1–"}${optional ? " " : ""}12 letters or numbers only. Enter just this part, not the full hyphenated SKU.`);
    return input.trim().toUpperCase();
  };
  const colours = data.designColours === null || data.designColours === "" ? null : Number(data.designColours);
  if (colours !== null && (!Number.isInteger(colours) || colours < 1 || colours > 12)) throw new Error("Enter the number of colours in the design, from 1 to 12.");
  if (data.element !== undefined && (typeof data.element !== "string" || !["M", "B", "D", "G"].includes(data.element))) throw new Error("Choose MC, Bboy, DJ or Graff for the 4 Elements design.");
  if (!data.colourCodes || typeof data.colourCodes !== "object" || Array.isArray(data.colourCodes) || Object.keys(data.colourCodes).length > 100) throw new Error("Check the garment colour codes.");
  const overrides: Record<string, string> = Object.create(null);
  for (const [colour, raw] of Object.entries(data.colourCodes)) {
    if (!colour.trim() || colour.length > 100) throw new Error("Check the garment colour names.");
    // Empty overrides mean use the known default; obsolete blank colours must not block a copied item.
    if (raw === "" || (typeof raw === "string" && !raw.trim())) continue;
    overrides[word(colour)] = code(raw, `${colour} colour abbreviation`);
  }
  return { ...(data.element !== undefined ? { element: data.element as ClothingSkuConfig["element"] } : {}), ...(data.version === 2 ? { version: 2 as const, audience: data.audience as "adult" | "kids" } : {}), enabled: data.enabled, rangeCode: code(data.rangeCode, "Range abbreviation", !data.enabled), designColours: colours, typeCode: code(data.typeCode, "Product type abbreviation", !data.enabled), designCode: code(data.designCode, "Design code", true), sizeSuffix: data.sizeSuffix, colourCodes: overrides };
}
export function clothingSkuBase(config: ClothingSkuConfig): string {
  const checked=parseClothingSkuConfig(config)!;
  if (checked.version === 2 && /^(A|K)$/.test(checked.designCode)) throw new Error("A/K belongs in SKU audience, not Design code. Clear Design code and choose Adult or Kids below.");
  return ["HH", checked.element ? `4E${checked.element}` : checked.rangeCode, checked.designColours === null ? "" : `${checked.designColours}C`, checked.typeCode, checked.designCode].filter(Boolean).join("-");
}
export function generateClothingSkus<T extends { size: string; color: string; sku?: string | null }>(brand: unknown, config: ClothingSkuConfig, variants: readonly T[]) {
  if (!isHipHopBrand(brand)) throw new Error("Automatic HH SKUs apply to HipHop100 products. Use manual SKUs for other brands.");
  const checked = parseClothingSkuConfig(config)!;
  const base = clothingSkuBase(checked);
  const colourNames = new Map<string, string>();
  const generated = variants.map(variant => {
    const colour = word(variant.color), colourCode = checked.colourCodes[colour] || (checked.version === 2 ? clothingColourCode(variant.color) : legacyColourCode(variant.color));
    if (!colourCode) throw new Error(`Enter a colour abbreviation for ${variant.color || "each garment colour"}.`);
    if (colourNames.has(colourCode) && colourNames.get(colourCode) !== colour) throw new Error(`Different garment colours use ${colourCode}. Give them separate colour abbreviations.`);
    colourNames.set(colourCode, colour);
    const rawSize = variant.size.trim();
    const oneSize = !rawSize || /^(?:one[ -]?size(?: fits all)?|os|osfa|o\/s|n\/?a)$/i.test(rawSize);
    const size = !oneSize && (checked.version === 2 || checked.sizeSuffix) ? rawSize.toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
    if (!oneSize && (checked.version === 2 || checked.sizeSuffix) && (!size || size.length > 16)) throw new Error("Check the size abbreviation for this variant.");
    const sizeAudience = `${oneSize ? "" : size}${checked.audience === "kids" ? "K" : "A"}`;
    return { ...variant, sku: (checked.version === 2 ? [base, sizeAudience, colourCode] : [base, colourCode, size]).filter(Boolean).join("-") };
  });
  const distinct = [...new Set(generated.map(row => row.sku))];
  if ((checked.version === 2 || checked.sizeSuffix) && distinct.length !== generated.length) throw new Error("Two variants generate the same SKU. Check their sizes and colour abbreviations.");
  return { sku: distinct.length === 1 ? distinct[0] : [base, checked.version === 2 ? (checked.audience === "kids" ? "K" : "A") : ""].filter(Boolean).join("-"), variants: generated };
}

export function upgradeClothingSkuConfig(current: ClothingSkuConfig, range: string, category: string): ClothingSkuConfig {
  if (current.version === 2) return { ...current, colourCodes: { ...current.colourCodes } };
  return { ...newClothingSkuConfig(range, category), enabled: current.enabled, designColours: current.designColours, designCode: current.designCode, colourCodes: Object.fromEntries(Object.entries(current.colourCodes).filter(([colour]) => !clothingColourCode(colour))) };
}

export const clothingElements = [
  { code: "M", name: "MC" }, { code: "B", name: "Bboy" }, { code: "D", name: "DJ" }, { code: "G", name: "Graff" },
] as const;
export function prepareClothingSkuConfig(config: ClothingSkuConfig, range: string): ClothingSkuConfig {
  if (!config.enabled || config.version !== 2) return config;
  if (normaliseClothingRange(range) !== "4-elements") {
    const { element: _element, ...rest } = config;
    return rest;
  }
  const element = config.element || (/^4E[MBDG]$/.test(config.rangeCode) ? config.rangeCode.slice(-1) as ClothingSkuConfig["element"] : undefined);
  if (!element) throw new Error("Choose the 4 Elements design: MC, Bboy, DJ or Graff.");
  return { ...config, element, rangeCode: `4E${element}` };
}

export function previewClothingSkus<T extends {size:string;color:string;sku?:string|null}>(brand:unknown,config:ClothingSkuConfig,range:string,variants:readonly T[]) {
  const empty=variants.map(()=>({sku:"",error:""}));
  let prepared:ClothingSkuConfig,base:string;
  try {
    if(!isHipHopBrand(brand))throw Error("Automatic HH SKUs apply to HipHop100 products.");
    prepared=prepareClothingSkuConfig(parseClothingSkuConfig(config)!,range);base=clothingSkuBase(prepared);
  } catch(error){return {base:"",main:"",rows:empty,result:null,error:error instanceof Error?error.message:"Choose the SKU settings above."};}
  const rows=variants.map(variant=>{
    if(!variant.color.trim())return {sku:"",error:"Enter a garment colour or remove this unused variant."};
    try {return {sku:generateClothingSkus(brand,prepared,[variant]).variants[0].sku,error:""};}
    catch(error){return {sku:"",error:error instanceof Error?error.message:"Complete this size and colour."};}
  });
  try {
    const result=generateClothingSkus(brand,prepared,variants);
    return {base,main:result.sku,rows,result,error:""};
  } catch(error){return {base,main:[base,prepared.version===2?(prepared.audience==="kids"?"K":"A"):""].filter(Boolean).join("-"),rows,result:null,error:error instanceof Error?error.message:"Complete the variant options."};}
}
export function copiedClothingSkuConfig(brand:unknown,range:string,category:string,value:unknown,kids=false):ClothingSkuConfig {
  let previous:ClothingSkuConfig|null=null;
  try {previous=parseClothingSkuConfig(value);} catch { /* New copies can start with valid defaults without changing the source. */ }
  const config=previous?upgradeClothingSkuConfig(previous,range,category):newClothingSkuConfig(range,category);
  return {...config,enabled:isHipHopBrand(brand),audience:kids?"kids":config.audience};
}
