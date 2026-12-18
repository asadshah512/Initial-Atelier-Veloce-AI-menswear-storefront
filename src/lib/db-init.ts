import { prisma, isDatabaseConfigured } from "./prisma";
import { SEED_PRODUCTS } from "./catalog-data";

const globalForDbInit = globalThis as unknown as {
  dbInitPromise: Promise<{ ok: boolean; error?: string }> | null;
};

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subCategory" TEXT NOT NULL DEFAULT '',
    "styleTag" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "fabric" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL,
    "costPrice" DOUBLE PRECISION NOT NULL,
    "basePrice" DOUBLE PRECISION NOT NULL,
    "currentPrice" DOUBLE PRECISION NOT NULL,
    "maxPriceCap" DOUBLE PRECISION NOT NULL,
    "minMarginPercent" DOUBLE PRECISION NOT NULL DEFAULT 20,
    "stock" INTEGER NOT NULL,
    "autoPricingEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Product_slug_key" ON "Product"("slug");`,
  `CREATE INDEX IF NOT EXISTS "Product_category_idx" ON "Product"("category");`,
  `CREATE INDEX IF NOT EXISTS "Product_styleTag_idx" ON "Product"("styleTag");`,

  `CREATE TABLE IF NOT EXISTS "CompetitorPrice" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "competitorName" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "url" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CompetitorPrice_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CompetitorPrice_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "CompetitorPrice_productId_competitorName_key" ON "CompetitorPrice"("productId", "competitorName");`,
  `CREATE INDEX IF NOT EXISTS "CompetitorPrice_productId_idx" ON "CompetitorPrice"("productId");`,

  `CREATE TABLE IF NOT EXISTS "PriceLog" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "oldPrice" DOUBLE PRECISION NOT NULL,
    "newPrice" DOUBLE PRECISION NOT NULL,
    "competitorPrice" DOUBLE PRECISION,
    "triggerType" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PriceLog_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PriceLog_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE
  );`,
  `CREATE INDEX IF NOT EXISTS "PriceLog_productId_idx" ON "PriceLog"("productId");`,
  `CREATE INDEX IF NOT EXISTS "PriceLog_createdAt_idx" ON "PriceLog"("createdAt");`,

  `CREATE TABLE IF NOT EXISTS "Order" (
    "id" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "shippingAddress" TEXT NOT NULL,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "shippingCost" DOUBLE PRECISION NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Order_orderNumber_key" ON "Order"("orderNumber");`,
  `CREATE INDEX IF NOT EXISTS "Order_createdAt_idx" ON "Order"("createdAt");`,
  `CREATE INDEX IF NOT EXISTS "Order_status_idx" ON "Order"("status");`,

  `CREATE TABLE IF NOT EXISTS "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "quantity" INTEGER NOT NULL,
    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE
  );`,
  `CREATE INDEX IF NOT EXISTS "OrderItem_orderId_idx" ON "OrderItem"("orderId");`,
  `CREATE INDEX IF NOT EXISTS "OrderItem_productId_idx" ON "OrderItem"("productId");`,

  `CREATE TABLE IF NOT EXISTS "ChatSession" (
    "id" TEXT NOT NULL,
    "currentSlug" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChatSession_pkey" PRIMARY KEY ("id")
  );`,

  `CREATE TABLE IF NOT EXISTS "ChatMessage" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ChatMessage_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ChatSession"("id") ON DELETE CASCADE ON UPDATE CASCADE
  );`,
  `CREATE INDEX IF NOT EXISTS "ChatMessage_sessionId_idx" ON "ChatMessage"("sessionId");`,
];

export async function seedCatalogIfEmpty(): Promise<number> {
  const existingCount = await prisma.product.count();
  if (existingCount > 0) return existingCount;

  for (const item of SEED_PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {},
      create: {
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
      },
    });

    for (const comp of item.competitors) {
      await prisma.competitorPrice.upsert({
        where: {
          productId_competitorName: {
            productId: product.id,
            competitorName: comp.competitorName,
          },
        },
        update: {},
        create: {
          productId: product.id,
          competitorName: comp.competitorName,
          price: comp.price,
          url: comp.url,
        },
      });
    }

    if (item.currentPrice !== item.basePrice) {
      const lowestComp = Math.min(...item.competitors.map((c) => c.price));
      await prisma.priceLog.create({
        data: {
          productId: product.id,
          oldPrice: item.basePrice,
          newPrice: item.currentPrice,
          competitorPrice: lowestComp,
          triggerType: "CRON",
          reason: `Initial market alignment: undercut lowest competitor ($${lowestComp.toFixed(2)}) within margin guardrail`,
        },
      });
    }
  }

  return SEED_PRODUCTS.length;
}

async function runInitialization(): Promise<{ ok: boolean; error?: string }> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      error: "No DATABASE_URL or POSTGRES_PRISMA_URL environment variable configured.",
    };
  }

  try {
    // Ensure all tables & indexes exist even if prisma db push has not been run yet
    for (const stmt of SCHEMA_STATEMENTS) {
      await prisma.$executeRawUnsafe(stmt);
    }
    await seedCatalogIfEmpty();
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database initialization failed";
    console.error("Database initialization failed:", err);
    // Reset promise so subsequent requests can retry once DB is reachable
    globalForDbInit.dbInitPromise = null;
    return { ok: false, error: message };
  }
}

export async function ensureDatabaseInitialized(
  force = false
): Promise<{ ok: boolean; error?: string }> {
  if (force || !globalForDbInit.dbInitPromise) {
    globalForDbInit.dbInitPromise = runInitialization();
  }
  return globalForDbInit.dbInitPromise;
}
