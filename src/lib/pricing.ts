import type { CompetitorPriceDTO, ProductDTO, RepriceItemResult } from "./types";

export function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeMinMarginFloor(costPrice: number, minMarginPercent: number): number {
  return roundCents(costPrice * (1 + minMarginPercent / 100));
}

export function evaluateDynamicPrice(
  product: Pick<
    ProductDTO,
    | "id"
    | "name"
    | "slug"
    | "costPrice"
    | "basePrice"
    | "currentPrice"
    | "maxPriceCap"
    | "minMarginPercent"
    | "stock"
    | "autoPricingEnabled"
  >,
  competitors: Pick<CompetitorPriceDTO, "competitorName" | "price">[]
): RepriceItemResult {
  const oldPrice = roundCents(product.currentPrice);
  const minFloor = computeMinMarginFloor(product.costPrice, product.minMarginPercent);
  const lowestComp =
    competitors.length > 0
      ? roundCents(Math.min(...competitors.map((c) => c.price)))
      : null;

  if (!product.autoPricingEnabled) {
    return {
      productId: product.id,
      name: product.name,
      slug: product.slug,
      oldPrice,
      newPrice: oldPrice,
      lowestCompetitorPrice: lowestComp,
      changed: false,
      reason: "Auto-pricing disabled for this product",
    };
  }

  let newPrice = oldPrice;
  let reason = "Price optimal — aligned with market and margin targets";

  // Guardrail check first: never stay below minimum margin floor
  if (oldPrice < minFloor) {
    newPrice = minFloor;
    reason = `Margin floor guardrail enforced: raised to $${minFloor.toFixed(2)} (${product.minMarginPercent}% min margin)`;
  }
  // Rule 2: Critical low stock (<= 3 units) -> hold or raise toward maxPriceCap
  else if (product.stock <= 3) {
    if (oldPrice < product.maxPriceCap) {
      const scarcityStep = roundCents(Math.max(oldPrice + 5, oldPrice * 1.06));
      newPrice = Math.max(minFloor, Math.min(product.maxPriceCap, scarcityStep));
      reason = `Low-stock margin protection (${product.stock} left): adjusted upward toward cap ($${product.maxPriceCap.toFixed(2)})`;
    } else {
      reason = `Low-stock margin protection (${product.stock} left): held at max cap ($${product.maxPriceCap.toFixed(2)})`;
    }
  }
  // Rule 1: Lowest active competitor is cheaper than us -> undercut by $1 or 2% if above floor
  else if (lowestComp !== null && lowestComp < oldPrice) {
    const undercutByPercent = roundCents(lowestComp * 0.98);
    const undercutByDollar = roundCents(lowestComp - 1);
    const targetUndercut = Math.min(undercutByPercent, undercutByDollar);

    if (targetUndercut >= minFloor) {
      newPrice = Math.min(product.maxPriceCap, targetUndercut);
      reason = `Undercut lowest competitor ($${lowestComp.toFixed(2)}) while honoring $${minFloor.toFixed(2)} margin floor`;
    } else if (oldPrice > minFloor && lowestComp >= minFloor) {
      // Cannot undercut fully, but can still narrow gap safely at floor
      newPrice = minFloor;
      reason = `Matched minimum margin floor ($${minFloor.toFixed(2)}) to stay competitive against $${lowestComp.toFixed(2)}`;
    } else {
      reason = `Competitor ($${lowestComp.toFixed(2)}) is below ${product.minMarginPercent}% margin floor ($${minFloor.toFixed(2)}); held price to protect margin`;
    }
  }
  // Rule 3: All competitors priced significantly higher (>5% above us) -> gradually adjust upward staying >=3% below lowest competitor
  else if (lowestComp !== null && lowestComp > oldPrice * 1.05) {
    const ceilingBelowMarket = roundCents(lowestComp * 0.97);
    const gradualIncrease = roundCents(oldPrice * 1.04);
    const candidate = Math.min(product.maxPriceCap, ceilingBelowMarket, gradualIncrease);

    if (candidate > oldPrice + 0.01) {
      newPrice = Math.max(minFloor, candidate);
      reason = `Competitors priced higher (lowest $${lowestComp.toFixed(2)}): raised +4% while staying >=3% below market`;
    }
  }

  // Final strict guardrail enforcement
  newPrice = roundCents(Math.max(minFloor, Math.min(Math.max(product.maxPriceCap, minFloor), newPrice)));
  const changed = Math.abs(newPrice - oldPrice) >= 0.01;

  return {
    productId: product.id,
    name: product.name,
    slug: product.slug,
    oldPrice,
    newPrice,
    lowestCompetitorPrice: lowestComp,
    changed,
    reason,
  };
}
