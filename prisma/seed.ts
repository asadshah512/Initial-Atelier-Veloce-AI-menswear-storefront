import { PrismaClient } from "@prisma/client";
import { SEED_PRODUCTS } from "../src/lib/catalog-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Atelier Veloce Menswear catalog...");

  for (const item of SEED_PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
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
        update: {
          price: comp.price,
          url: comp.url,
        },
        create: {
          productId: product.id,
          competitorName: comp.competitorName,
          price: comp.price,
          url: comp.url,
        },
      });
    }

    const existingLogs = await prisma.priceLog.count({
      where: { productId: product.id },
    });

    if (existingLogs === 0 && item.currentPrice !== item.basePrice) {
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

  console.log(`Seeded ${SEED_PRODUCTS.length} men's apparel products with competitor feeds.`);
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
