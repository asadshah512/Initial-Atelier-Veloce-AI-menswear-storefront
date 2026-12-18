import { prisma, isDatabaseConfigured } from "./prisma";
import { ensureDatabaseInitialized } from "./db-init";
import { SEED_PRODUCTS } from "./catalog-data";
import type { CompetitorPriceDTO, OrderDTO, PriceLogDTO, ProductDTO } from "./types";

function serializeProduct(record: {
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
  competitorPrices?: {
    id: string;
    productId: string;
    competitorName: string;
    price: number;
    url: string | null;
    updatedAt: Date;
  }[];
  priceLogs?: {
    id: string;
    productId: string;
    oldPrice: number;
    newPrice: number;
    competitorPrice: number | null;
    triggerType: string;
    reason: string;
    createdAt: Date;
  }[];
}): ProductDTO {
  return {
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    competitorPrices: (record.competitorPrices ?? []).map((cp) => ({
      ...cp,
      updatedAt: cp.updatedAt.toISOString(),
    })),
    priceLogs: record.priceLogs?.map((log) => ({
      ...log,
      createdAt: log.createdAt.toISOString(),
    })),
  };
}

export function getFallbackCatalog(): ProductDTO[] {
  const now = new Date().toISOString();
  return SEED_PRODUCTS.map((item, idx) => {
    const productId = `seed-${idx + 1}`;
    const competitorPrices: CompetitorPriceDTO[] = item.competitors.map((c, cIdx) => ({
      id: `seed-comp-${idx + 1}-${cIdx + 1}`,
      productId,
      competitorName: c.competitorName,
      price: c.price,
      url: c.url,
      updatedAt: now,
    }));

    return {
      id: productId,
      name: item.name,
      slug: item.slug,
      description: item.description,
      category: item.category,
      subCategory: item.subCategory,
      styleTag: item.styleTag,
      color: item.color,
      fabric: item.fabric,
      imageUrl: item.imageUrl,
      costPrice: item.costPrice,
      basePrice: item.basePrice,
      currentPrice: item.currentPrice,
      maxPriceCap: item.maxPriceCap,
      minMarginPercent: item.minMarginPercent,
      stock: item.stock,
      autoPricingEnabled: item.autoPricingEnabled,
      createdAt: now,
      updatedAt: now,
      competitorPrices,
      priceLogs: [],
    };
  });
}

export async function getAllProducts(options?: {
  category?: string;
  search?: string;
}): Promise<{ products: ProductDTO[]; usingFallback: boolean; dbError?: string }> {
  if (!isDatabaseConfigured()) {
    return {
      products: filterFallback(getFallbackCatalog(), options),
      usingFallback: true,
      dbError: "DATABASE_URL is not configured in environment variables.",
    };
  }

  const init = await ensureDatabaseInitialized();
  if (!init.ok) {
    return {
      products: filterFallback(getFallbackCatalog(), options),
      usingFallback: true,
      dbError: init.error,
    };
  }

  try {
    const where: Record<string, unknown> = {};
    if (options?.category && options.category !== "All") {
      if (options.category === "Accessories") {
        where.category = { in: ["Ties", "Belts", "Loafers", "Accessories"] };
      } else {
        where.category = options.category;
      }
    }

    if (options?.search && options.search.trim().length > 0) {
      const q = options.search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { color: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
        { styleTag: { contains: q, mode: "insensitive" } },
      ];
    }

    const records = await prisma.product.findMany({
      where,
      include: {
        competitorPrices: { orderBy: { price: "asc" } },
      },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });

    if (records.length === 0 && !options?.category && !options?.search) {
      return {
        products: getFallbackCatalog(),
        usingFallback: true,
        dbError: "Database connected, but catalog table is empty.",
      };
    }

    return {
      products: records.map(serializeProduct),
      usingFallback: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database query failed";
    console.warn("Database query failed, falling back to snapshot catalog:", error);
    return {
      products: filterFallback(getFallbackCatalog(), options),
      usingFallback: true,
      dbError: message,
    };
  }
}

function filterFallback(
  items: ProductDTO[],
  options?: { category?: string; search?: string }
): ProductDTO[] {
  let result = items;
  if (options?.category && options.category !== "All") {
    if (options.category === "Accessories") {
      result = result.filter((p) =>
        ["Ties", "Belts", "Loafers", "Accessories"].includes(p.category)
      );
    } else {
      result = result.filter(
        (p) => p.category.toLowerCase() === options.category!.toLowerCase()
      );
    }
  }
  if (options?.search && options.search.trim()) {
    const q = options.search.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.styleTag.toLowerCase().includes(q)
    );
  }
  return result;
}

export async function getProductBySlug(
  slug: string
): Promise<{ product: ProductDTO | null; usingFallback: boolean }> {
  if (!isDatabaseConfigured()) {
    const found = getFallbackCatalog().find((p) => p.slug === slug) ?? null;
    return { product: found, usingFallback: true };
  }

  const init = await ensureDatabaseInitialized();
  if (!init.ok) {
    const found = getFallbackCatalog().find((p) => p.slug === slug) ?? null;
    return { product: found, usingFallback: true };
  }

  try {
    const record = await prisma.product.findUnique({
      where: { slug },
      include: {
        competitorPrices: { orderBy: { price: "asc" } },
        priceLogs: { orderBy: { createdAt: "desc" }, take: 15 },
      },
    });
    if (!record) {
      const fallback = getFallbackCatalog().find((p) => p.slug === slug) ?? null;
      return { product: fallback, usingFallback: Boolean(fallback) };
    }
    return { product: serializeProduct(record), usingFallback: false };
  } catch (error) {
    console.warn("getProductBySlug fallback:", error);
    const found = getFallbackCatalog().find((p) => p.slug === slug) ?? null;
    return { product: found, usingFallback: true };
  }
}

export async function getRecentPriceLogs(limit = 40): Promise<PriceLogDTO[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }
  const init = await ensureDatabaseInitialized();
  if (!init.ok) return [];

  try {
    const logs = await prisma.priceLog.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { name: true, slug: true } },
      },
    });
    return logs.map((l) => ({
      id: l.id,
      productId: l.productId,
      productName: l.product.name,
      productSlug: l.product.slug,
      oldPrice: l.oldPrice,
      newPrice: l.newPrice,
      competitorPrice: l.competitorPrice,
      triggerType: l.triggerType,
      reason: l.reason,
      createdAt: l.createdAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function getRecentOrders(limit = 50): Promise<OrderDTO[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }
  const init = await ensureDatabaseInitialized();
  if (!init.ok) return [];

  try {
    const orders = await prisma.order.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      include: { items: true },
    });
    return orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      shippingAddress: o.shippingAddress,
      subtotal: o.subtotal,
      shippingCost: o.shippingCost,
      total: o.total,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
      items: o.items,
    }));
  } catch {
    return [];
  }
}
