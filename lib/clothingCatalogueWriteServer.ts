import "server-only";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { clothingPreorderAudience } from "@/lib/clothingPreorders";
import { PreorderError, matchingVariantValues } from "@/lib/clothingPreorderPricing";
import { productPreorderLock } from "@/lib/clothingPreorderStock";
import { generateClothingSkus, prepareClothingSkuConfig, parseClothingSkuConfig } from "@/lib/clothingSku";

type Variant = { size: string; color: string; stock: number; sku: string | null };
export async function saveClothingWithSkus(data: Record<string, any>, variants: Variant[], configInput: unknown, id?: string) {
  return prisma.$transaction(async tx => {
    await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1))::text AS locked", "raf-clothing-sku-writes");
    if (id) await productPreorderLock(tx, id);
    const current = id ? await tx.product.findUnique({ where: { id }, include: { variants: true } }) : null;
    if (id && !current) throw new PreorderError("Clothing item not found.", 404);
    let config;
    try { config = parseClothingSkuConfig(configInput === undefined ? current?.skuConfig : configInput); }
    catch (error) { throw new PreorderError(error instanceof Error ? error.message : "Check SKU settings."); }
    const next = { ...data };
    const preorder = Boolean(clothingPreorderAudience(data.tags));
    const key = (v: { size: string; color: string }) => JSON.stringify([v.size, v.color]);
    variants = variants.map(v => ({ ...v, stock: preorder ? current?.variants.find(old => key(old) === key(v))?.stock || 0 : v.stock }));
    if (config?.enabled) {
      if (data.range === "keepit100" && config.designColours !== null && ![1, 2].includes(config.designColours)) throw new PreorderError("#KeepIt100: choose 1C, 2C or omit the design colour count.");
      try { config = prepareClothingSkuConfig(config, data.range); const generated = generateClothingSkus(data.brand, config, variants); next.sku = generated.sku; variants = generated.variants; }
      catch (error) { throw new PreorderError(error instanceof Error ? error.message : "Check SKU settings."); }
    }
    if (configInput !== undefined) next.skuConfig = config === null ? Prisma.DbNull : config as Prisma.InputJsonValue;
    const codes = [...new Set([next.sku, ...variants.map(v => v.sku)].filter((v): v is string => typeof v === "string" && Boolean(v.trim())).map(v => v.trim()))];
    if (codes.length) {
      const matches = codes.map(code => ({ sku: { equals: code, mode: "insensitive" as const } }));
      const collision = await tx.product.findFirst({ where: { ...(id ? { id: { not: id } } : {}), OR: [...matches, { variants: { some: { OR: matches } } }] }, select: { name: true } });
      if (collision) throw new PreorderError(`This SKU is already used by ${collision.name}. Add a distinct design code or correct the SKU.`, 409);
    }
    if (!id) return tx.product.create({ data: { ...next, variants: { create: variants } } as Prisma.ProductCreateInput, include: { variants: true } });
    const active = await tx.clothingPreorder.count({ where: { productId: id, status: { in: ["pending_deposit", "deposit_paid", "balance_due"] } } });
    if (active && current) {
      const sameOptions = current.variants.length === variants.length && current.variants.every(old => variants.some(v => key(v) === key(old)));
      if (!sameOptions || (!preorder && !matchingVariantValues(current.variants, variants))) throw new PreorderError("This item has open pre-orders. Keep its existing sizes and colours; ordinary stock must stay unchanged until those orders are resolved.", 409);
      for (const v of variants) {
        const old = current.variants.find(row => key(row) === key(v))!;
        await tx.productVariant.updateMany({ where: { id: old.id, productId: id }, data: { sku: v.sku } });
      }
      return tx.product.update({ where: { id }, data: next, include: { variants: true } });
    }
    await tx.productVariant.deleteMany({ where: { productId: id } });
    return tx.product.update({ where: { id }, data: { ...next, variants: { create: variants } }, include: { variants: true } });
  }, { maxWait: 10000, timeout: 15000 });
}
