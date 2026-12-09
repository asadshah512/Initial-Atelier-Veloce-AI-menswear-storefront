import { NextRequest, NextResponse } from "next/server";
import { getAllProducts } from "@/lib/store-data";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { verifyAdminRequest } from "@/lib/admin-auth";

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
    const { productId, autoPricingEnabled, minMarginPercent, maxPriceCap, stock } =
      body as {
        productId?: string;
        autoPricingEnabled?: boolean;
        minMarginPercent?: number;
        maxPriceCap?: number;
        stock?: number;
      };

    if (!productId) {
      return NextResponse.json({ error: "productId is required" }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (typeof autoPricingEnabled === "boolean") {
      updateData.autoPricingEnabled = autoPricingEnabled;
    }
    if (typeof minMarginPercent === "number" && minMarginPercent >= 0 && minMarginPercent <= 200) {
      updateData.minMarginPercent = minMarginPercent;
    }
    if (typeof maxPriceCap === "number" && maxPriceCap > 0) {
      updateData.maxPriceCap = maxPriceCap;
    }
    if (typeof stock === "number" && stock >= 0) {
      updateData.stock = Math.floor(stock);
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: updateData,
      include: { competitorPrices: { orderBy: { price: "asc" } } },
    });

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("PATCH /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to update product configuration" },
      { status: 500 }
    );
  }
}
