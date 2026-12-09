import { NextRequest, NextResponse } from "next/server";
import { getAllProducts, getProductBySlug } from "@/lib/store-data";
import { generateOutfitRecommendation } from "@/lib/recommendations";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    const productId = searchParams.get("productId");

    if (!slug && !productId) {
      return NextResponse.json(
        { error: "slug or productId query parameter is required" },
        { status: 400 }
      );
    }

    const { products } = await getAllProducts();
    let anchor = slug
      ? (await getProductBySlug(slug)).product
      : products.find((p) => p.id === productId) ?? null;

    if (!anchor && slug) {
      anchor = products.find((p) => p.slug === slug) ?? null;
    }

    if (!anchor) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const result = await generateOutfitRecommendation(anchor, products);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/recommendations error:", error);
    return NextResponse.json(
      { error: "Failed to generate outfit recommendations" },
      { status: 500 }
    );
  }
}
