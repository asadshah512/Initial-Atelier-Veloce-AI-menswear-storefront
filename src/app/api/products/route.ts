import { NextRequest, NextResponse } from "next/server";
import { getAllProducts } from "@/lib/store-data";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { ensureDatabaseInitialized } from "@/lib/db-init";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { computeMinMarginFloor, roundCents } from "@/lib/pricing";

export const dynamic = "force-dynamic";

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function serializeProductRecord(record: {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  subCategory: string;
  styleTag: string;
  color: string;
  fabric: string;
  imageUrl: string;
  costPrice: number;
  basePrice: number;
  currentPrice: number;
  maxPriceCap: number;
  minMarginPercent: number;
  stock: number;
  autoPricingEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  competitorPrices: {
    id: string;
    productId: string;
    competitorName: string;
    price: number;
    url: string | null;
    updatedAt: Date;
  }[];
}) {
  return {
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    competitorPrices: record.competitorPrices.map((cp) => ({
      ...cp,
      updatedAt: cp.updatedAt.toISOString(),
    })),
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") ?? undefined;
    const search = searchParams.get("search") ?? undefined;

    const data = await getAllProducts({ category, search });
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to load products" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured" },
      { status: 503 }
    );
  }

  const init = await ensureDatabaseInitialized();
  if (!init.ok) {
    return NextResponse.json(
      { error: init.error ?? "Database unavailable" },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    const description = String(body?.description ?? "").trim();
    const category = String(body?.category ?? "").trim();
    const subCategory = String(body?.subCategory ?? "").trim();
    const styleTag = String(body?.styleTag ?? "smart-casual").trim();
    const color = String(body?.color ?? "").trim();
    const fabric = String(body?.fabric ?? "").trim();
    const imageUrl = String(body?.imageUrl ?? "").trim();

    const costPrice = roundCents(Number(body?.costPrice));
    const basePrice = roundCents(Number(body?.basePrice));
    const currentPriceRaw =
      body?.currentPrice !== undefined && body?.currentPrice !== ""
        ? Number(body.currentPrice)
        : basePrice;
    const currentPrice = roundCents(currentPriceRaw);
    const minMarginPercent =
      body?.minMarginPercent !== undefined && body?.minMarginPercent !== ""
        ? Number(body.minMarginPercent)
        : 20;
    const maxPriceCapRaw =
      body?.maxPriceCap !== undefined && body?.maxPriceCap !== ""
        ? Number(body.maxPriceCap)
        : Math.round(basePrice * 1.25);
    const maxPriceCap = roundCents(maxPriceCapRaw);
    const stock = Math.floor(Number(body?.stock ?? 10));
    const autoPricingEnabled = body?.autoPricingEnabled !== false;

    const competitors = Array.isArray(body?.competitors)
      ? (body.competitors as { competitorName?: string; price?: number; url?: string }[])
          .filter(
            (c) =>
              c &&
              String(c.competitorName ?? "").trim().length > 0 &&
              Number.isFinite(Number(c.price)) &&
              Number(c.price) > 0
          )
          .map((c) => ({
            competitorName: String(c.competitorName).trim(),
            price: roundCents(Number(c.price)),
            url: c.url ? String(c.url).trim() : null,
          }))
      : [];

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Product name is required." }, { status: 400 });
    }
    if (!description || description.length < 5) {
      return NextResponse.json(
        { error: "Product description is required (at least 5 characters)." },
        { status: 400 }
      );
    }
    if (!category) {
      return NextResponse.json({ error: "Category is required." }, { status: 400 });
    }
    if (!color) {
      return NextResponse.json({ error: "Color is required." }, { status: 400 });
    }
    if (!imageUrl) {
      return NextResponse.json(
        { error: "Please provide an image URL or upload a product photo." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(costPrice) || costPrice < 0) {
      return NextResponse.json({ error: "Valid cost price is required." }, { status: 400 });
    }
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      return NextResponse.json({ error: "Valid base price is required." }, { status: 400 });
    }
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
      return NextResponse.json({ error: "Valid selling price is required." }, { status: 400 });
    }
    if (!Number.isFinite(minMarginPercent) || minMarginPercent < 0 || minMarginPercent > 200) {
      return NextResponse.json(
        { error: "Minimum margin percent must be between 0 and 200." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(maxPriceCap) || maxPriceCap < currentPrice) {
      return NextResponse.json(
        { error: "Max price cap must be greater than or equal to the selling price." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(stock) || stock < 0) {
      return NextResponse.json({ error: "Stock units must be 0 or greater." }, { status: 400 });
    }

    const minFloor = computeMinMarginFloor(costPrice, minMarginPercent);
    if (currentPrice < minFloor) {
      return NextResponse.json(
        {
          error: `Selling price ($${currentPrice.toFixed(2)}) cannot be below the ${minMarginPercent}% minimum margin floor ($${minFloor.toFixed(2)}).`,
        },
        { status: 400 }
      );
    }

    const baseSlug = slugifyName(String(body?.slug || name)) || `garment-${Date.now()}`;
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await prisma.product.create({
      data: {
        name,
        slug,
        description,
        category,
        subCategory: subCategory || category,
        styleTag: styleTag || "smart-casual",
        color,
        fabric: fabric || "100% Fine Natural Fiber",
        imageUrl,
        costPrice,
        basePrice,
        currentPrice,
        maxPriceCap,
        minMarginPercent,
        stock,
        autoPricingEnabled,
        ...(competitors.length > 0
          ? {
              competitorPrices: {
                create: competitors,
              },
            }
          : {}),
      },
      include: {
        competitorPrices: { orderBy: { price: "asc" } },
      },
    });

    return NextResponse.json(
      { product: serializeProductRecord(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured" },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const {
      productId,
      name,
      description,
      category,
      subCategory,
      styleTag,
      color,
      fabric,
      imageUrl,
      costPrice,
      basePrice,
      autoPricingEnabled,
      minMarginPercent,
      maxPriceCap,
      currentPrice,
      stock,
    } = body as {
      productId?: string;
      name?: string;
      description?: string;
      category?: string;
      subCategory?: string;
      styleTag?: string;
      color?: string;
      fabric?: string;
      imageUrl?: string;
      costPrice?: number;
      basePrice?: number;
      autoPricingEnabled?: boolean;
      minMarginPercent?: number;
      maxPriceCap?: number;
      currentPrice?: number;
      stock?: number;
    };

    if (!productId) {
      return NextResponse.json({ error: "productId is required" }, { status: 400 });
    }

    const existing = await prisma.product.findUnique({
      where: { id: productId },
      include: { competitorPrices: { orderBy: { price: "asc" } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (typeof name === "string" && name.trim().length >= 2) {
      updateData.name = name.trim();
    }
    if (typeof description === "string" && description.trim().length >= 5) {
      updateData.description = description.trim();
    }
    if (typeof category === "string" && category.trim()) {
      updateData.category = category.trim();
    }
    if (typeof subCategory === "string") {
      updateData.subCategory = subCategory.trim();
    }
    if (typeof styleTag === "string" && styleTag.trim()) {
      updateData.styleTag = styleTag.trim();
    }
    if (typeof color === "string" && color.trim()) {
      updateData.color = color.trim();
    }
    if (typeof fabric === "string") {
      updateData.fabric = fabric.trim();
    }
    if (typeof imageUrl === "string" && imageUrl.trim()) {
      updateData.imageUrl = imageUrl.trim();
    }

    let effectiveCostPrice = existing.costPrice;
    if (typeof costPrice === "number" && Number.isFinite(costPrice) && costPrice >= 0) {
      effectiveCostPrice = roundCents(costPrice);
      updateData.costPrice = effectiveCostPrice;
    }

    if (typeof basePrice === "number" && Number.isFinite(basePrice) && basePrice > 0) {
      updateData.basePrice = roundCents(basePrice);
    }

    if (typeof autoPricingEnabled === "boolean") {
      updateData.autoPricingEnabled = autoPricingEnabled;
    }

    let effectiveMinMargin = existing.minMarginPercent;
    if (
      typeof minMarginPercent === "number" &&
      Number.isFinite(minMarginPercent) &&
      minMarginPercent >= 0 &&
      minMarginPercent <= 200
    ) {
      effectiveMinMargin = minMarginPercent;
      updateData.minMarginPercent = minMarginPercent;
    }

    if (typeof maxPriceCap === "number" && Number.isFinite(maxPriceCap) && maxPriceCap > 0) {
      updateData.maxPriceCap = roundCents(maxPriceCap);
    }

    if (typeof stock === "number" && Number.isFinite(stock) && stock >= 0) {
      updateData.stock = Math.floor(stock);
    }

    let manualPriceChanged = false;
    let roundedNewPrice = existing.currentPrice;

    if (typeof currentPrice === "number" && Number.isFinite(currentPrice)) {
      roundedNewPrice = roundCents(currentPrice);
      const minFloor = computeMinMarginFloor(effectiveCostPrice, effectiveMinMargin);

      if (roundedNewPrice < minFloor) {
        return NextResponse.json(
          {
            error: `Price ($${roundedNewPrice.toFixed(2)}) cannot be below the ${effectiveMinMargin}% minimum margin floor ($${minFloor.toFixed(2)}).`,
          },
          { status: 400 }
        );
      }

      if (Math.abs(roundedNewPrice - existing.currentPrice) >= 0.01) {
        updateData.currentPrice = roundedNewPrice;
        manualPriceChanged = true;
      }
    }

    const lowestComp =
      existing.competitorPrices.length > 0
        ? Math.min(...existing.competitorPrices.map((c) => c.price))
        : null;

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id: productId },
        data: updateData,
        include: { competitorPrices: { orderBy: { price: "asc" } } },
      });

      if (manualPriceChanged) {
        await tx.priceLog.create({
          data: {
            productId: existing.id,
            oldPrice: existing.currentPrice,
            newPrice: roundedNewPrice,
            competitorPrice: lowestComp,
            triggerType: "MANUAL",
            reason: "Manual price override in Admin Dashboard",
          },
        });
      }

      return prod;
    });

    return NextResponse.json({
      product: serializeProductRecord(updated),
    });
  } catch (error) {
    console.error("PATCH /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to update product configuration" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured" },
      { status: 503 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");
    if (!productId) {
      return NextResponse.json({ error: "productId is required" }, { status: 400 });
    }

    const orderRefs = await prisma.orderItem.count({ where: { productId } });
    if (orderRefs > 0) {
      return NextResponse.json(
        {
          error:
            "This product is referenced by existing customer orders. Set stock to 0 or pause auto-pricing instead of deleting.",
        },
        { status: 409 }
      );
    }

    await prisma.product.delete({ where: { id: productId } });
    return NextResponse.json({ ok: true, deletedId: productId });
  } catch (error) {
    console.error("DELETE /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
