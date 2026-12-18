import { NextRequest, NextResponse } from "next/server";
import { getAllProducts } from "@/lib/store-data";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { computeMinMarginFloor, roundCents } from "@/lib/pricing";

export const dynamic = "force-dynamic";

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
      autoPricingEnabled,
      minMarginPercent,
      maxPriceCap,
      currentPrice,
      stock,
    } = body as {
      productId?: string;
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
      const minFloor = computeMinMarginFloor(existing.costPrice, effectiveMinMargin);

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
      product: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        competitorPrices: updated.competitorPrices.map((cp) => ({
          ...cp,
          updatedAt: cp.updatedAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    console.error("PATCH /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to update product configuration" },
      { status: 500 }
    );
  }
}
