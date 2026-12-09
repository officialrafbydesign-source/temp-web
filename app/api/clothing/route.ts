import { productPreorderLock } from "@/lib/clothingPreorderStock";
import { parseCustomDeposit, PreorderError, matchingVariantValues } from "@/lib/clothingPreorderPricing";
import { clothingPreorderAudience, parseDeliveryInformation } from "@/lib/clothingPreorders";
import { authorizeAdminApi } from "@/lib/adminApi";
import { catalogueAdminAction } from "@/lib/catalogueAdmin";
import { PUBLIC_CATALOGUE_WHERE, isPublicCatalogueItem } from "@/lib/catalogueVisibility";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ALLOWED_RANGES = new Set([
  "originals",
  "state-of-mind",
  "4-elements",
  "keepit100",
  "accessories-merch",
]);

function safeNumber(value: any): number | null {
  if (value === undefined || value === null || value === "") return null;

  const num = Number(value);

  return Number.isNaN(num) ? null : num;
}

function parseList(value: any): string[] {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  return value
    .toString()
    .split(",")
    .map((item: string) => item.trim())
    .filter(Boolean);
}

function containsConsoleUrl(values: any): boolean {
  if (!values) return false;

  const checkString = Array.isArray(values)
    ? values.join(" ")
    : values.toString();

  return checkString.includes("res-console.cloudinary.com");
}

function normaliseVariants(variants: any[]) {
  if (!Array.isArray(variants)) return [];

  return variants
    .filter((v) => v.size || v.color || v.stock)
    .map((v) => ({
      size: v.size || "",
      color: v.color || "",
      stock: safeNumber(v.stock) ?? 0,
      sku: v.sku || null,
    }));
}

function normaliseRange(value: any): string | null {
  if (!value) return null;

  const range = String(value).trim().toLowerCase();

  if (!ALLOWED_RANGES.has(range)) {
    return null;
  }

  return range;
}

export async function GET() {
  try {
    const products = await prisma.product.findMany({
        where: PUBLIC_CATALOGUE_WHERE,
      include: {
        variants: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(products);
  } catch (err) {
    console.error("GET clothing error:", err);

    return NextResponse.json(
      { error: "Failed to fetch clothing data" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const authorization = await authorizeAdminApi();
  if (!authorization.authorized) return authorization.response;
  try {
    const {
      name,
      brand,
      range,
      category,
      description,
      deliveryInformation,
      preorderDepositPence,
      price,
      salePrice,
      imageUrls,
      sku,
      tags,
      isPublished,
      variants,
    } = await req.json();

    if (containsConsoleUrl(imageUrls)) {
      return NextResponse.json(
        {
          error:
            "Invalid Image Asset Array: Use public Cloudinary Delivery URLs (res.cloudinary.com), not Console preview links.",
        },
        { status: 400 }
      );
    }

    let customDeposit: number | null | undefined;
    try { customDeposit = parseCustomDeposit(preorderDepositPence); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid deposit." }, { status: 400 }); }
    let deliveryCopy: string | null | undefined;
    try { deliveryCopy = parseDeliveryInformation(deliveryInformation); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid delivery information." }, { status: 400 }); }
    const parsedPrice = safeNumber(price);

    if (!name || parsedPrice === null) {
      return NextResponse.json(
        {
          error: "Missing required fields: name, price",
        },
        { status: 400 }
      );
    }

    const product = await prisma.product.create({
      data: {
        isPublished: typeof isPublished === "boolean" ? isPublished : !clothingPreorderAudience(parseList(tags)),
        name,
        brand: brand || null,
        range: normaliseRange(range),
        category: category || null,
        description: description || null,
        ...(deliveryCopy !== undefined ? { deliveryInformation: deliveryCopy } : {}),
        ...(customDeposit !== undefined ? { preorderDepositPence: customDeposit } : {}),
        price: parsedPrice,
        salePrice: safeNumber(salePrice),
        imageUrls: parseList(imageUrls),
        sku: sku || null,
        tags: parseList(tags),

        variants: {
          create: normaliseVariants(variants),
        },
      },

      include: {
        variants: true,
      },
    });

    return NextResponse.json(product);
  } catch (err) {
    console.error("POST clothing error:", err);

    return NextResponse.json(
      { error: "Failed to create clothing item" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const authorization = await authorizeAdminApi();
  if (!authorization.authorized) return authorization.response;
  try {
    const {
      id,
      name,
      brand,
      range,
      category,
      description,
      deliveryInformation,
      preorderDepositPence,
      price,
      salePrice,
      imageUrls,
      sku,
      tags,
      isPublished,
      variants,
    } = await req.json();

    if (!id) {
      return NextResponse.json(
        { error: "Missing clothing item id" },
        { status: 400 }
      );
    }

    if (containsConsoleUrl(imageUrls)) {
      return NextResponse.json(
        {
          error:
            "Invalid Image Asset Array: Use public Cloudinary Delivery URLs (res.cloudinary.com), not Console preview links.",
        },
        { status: 400 }
      );
    }

    let customDeposit: number | null | undefined;
    try { customDeposit = parseCustomDeposit(preorderDepositPence); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid deposit." }, { status: 400 }); }
    let deliveryCopy: string | null | undefined;
    try { deliveryCopy = parseDeliveryInformation(deliveryInformation); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid delivery information." }, { status: 400 }); }
    const parsedPrice = safeNumber(price);

    if (!name || parsedPrice === null) {
      return NextResponse.json(
        {
          error: "Missing required fields: name, price",
        },
        { status: 400 }
      );
    }

    const updatedProduct = await prisma.$transaction(async (tx) => {
      await productPreorderLock(tx, id);
      const active = await tx.clothingPreorder.count({ where: { productId: id, status: { in: ["pending_deposit", "deposit_paid", "balance_due"] } } });
      const keepVariants = active > 0;
      if (keepVariants) {
        const current = await tx.productVariant.findMany({ where: { productId: id } });
        if (!matchingVariantValues(current, normaliseVariants(variants))) throw new PreorderError("This item has open pre-orders. Keep its existing options and remaining stock unchanged; reload the product if stock has changed. You can still update its text and images.", 409);
      } else await tx.productVariant.deleteMany({ where: { productId: id } });

      return tx.product.update({
        where: {
          id,
        },

        data: {
          ...(typeof isPublished === "boolean" ? { isPublished } : {}),
          name,
          brand: brand || null,
          range: normaliseRange(range),
          category: category || null,
          description: description || null,
        ...(deliveryCopy !== undefined ? { deliveryInformation: deliveryCopy } : {}),
        ...(customDeposit !== undefined ? { preorderDepositPence: customDeposit } : {}),
          price: parsedPrice,
          salePrice: safeNumber(salePrice),
          imageUrls: parseList(imageUrls),
          sku: sku || null,
          tags: parseList(tags),

          ...(keepVariants ? {} : { variants: { create: normaliseVariants(variants) } }),
        },

        include: {
          variants: true,
        },
      });
    });

    return NextResponse.json(updatedProduct);
  } catch (err) {
    if (err instanceof PreorderError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("PUT clothing error:", err);

    return NextResponse.json(
      { error: "Failed to update clothing item" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  return catalogueAdminAction(req, "clothing", new URL(req.url).searchParams.get("id") || "");
}
