import { prisma, isDatabaseConfigured } from "./prisma";
import { ensureDatabaseInitialized } from "./db-init";
import { evaluateDynamicPrice, roundCents } from "./pricing";
import type { RepriceItemResult, RepriceRunResponse } from "./types";

export async function runRepriceEngine(
  triggerType: "CRON" | "MANUAL" | "SIMULATION",
  productId?: string
): Promise<RepriceRunResponse> {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured. Connect PostgreSQL to run dynamic repricing.");
  }

  const init = await ensureDatabaseInitialized();
  if (!init.ok) {
    throw new Error(init.error ?? "Database initialization failed.");
  }

  const products = await prisma.product.findMany({
    where: productId ? { id: productId } : undefined,
    include: { competitorPrices: true },
    orderBy: { name: "asc" },
  });

  const results: RepriceItemResult[] = [];
  let updated = 0;
  let skipped = 0;

  for (const product of products) {
    const evaluation = evaluateDynamicPrice(
      {
        id: product.id,
        name: product.name,
        slug: product.slug,
        costPrice: product.costPrice,
        basePrice: product.basePrice,
        currentPrice: product.currentPrice,
        maxPriceCap: product.maxPriceCap,
        minMarginPercent: product.minMarginPercent,
        stock: product.stock,
        autoPricingEnabled: product.autoPricingEnabled,
      },
      product.competitorPrices.map((cp) => ({
        competitorName: cp.competitorName,
        price: cp.price,
      }))
    );

    if (evaluation.changed) {
      await prisma.$transaction([
        prisma.product.update({
          where: { id: product.id },
          data: { currentPrice: evaluation.newPrice },
        }),
        prisma.priceLog.create({
          data: {
            productId: product.id,
            oldPrice: evaluation.oldPrice,
            newPrice: evaluation.newPrice,
            competitorPrice: evaluation.lowestCompetitorPrice,
            triggerType,
            reason: evaluation.reason,
          },
        }),
      ]);
      updated += 1;
    } else {
      skipped += 1;
    }

    results.push(evaluation);
  }

  return {
    processed: products.length,
    updated,
    skipped,
    triggerType,
    results,
    timestamp: new Date().toISOString(),
  };
}

export async function simulateMarketFluctuations(): Promise<{
  competitorsUpdated: number;
  repriceSummary: RepriceRunResponse;
}> {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured. Connect PostgreSQL to simulate market changes.");
  }

  const init = await ensureDatabaseInitialized();
  if (!init.ok) {
    throw new Error(init.error ?? "Database initialization failed.");
  }

  const competitors = await prisma.competitorPrice.findMany({
    include: {
      product: {
        select: { basePrice: true, costPrice: true },
      },
    },
  });

  let competitorsUpdated = 0;
  for (const comp of competitors) {
    // Realistic market move between -9% and +11%
    const swing = 0.91 + Math.random() * 0.2;
    const minRealistic = comp.product.costPrice * 1.05;
    const maxRealistic = comp.product.basePrice * 1.32;
    const nextPrice = roundCents(
      Math.max(minRealistic, Math.min(maxRealistic, comp.price * swing))
    );

    await prisma.competitorPrice.update({
      where: { id: comp.id },
      data: { price: nextPrice },
    });
    competitorsUpdated += 1;
  }

  const repriceSummary = await runRepriceEngine("SIMULATION");

  return {
    competitorsUpdated,
    repriceSummary,
  };
}
