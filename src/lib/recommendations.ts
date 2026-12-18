import { GoogleGenAI } from "@google/genai";
import { getGeminiApiKey, getGeminiModelCandidates, isModelNotFoundError } from "./gemini";
import type { ProductDTO, RecommendationResponse } from "./types";

const COMPLEMENTARY_CATEGORY_MAP: Record<string, string[]> = {
  Jackets: ["Shirts", "Trousers", "Belts", "Ties", "Loafers"],
  Shirts: ["Ties", "Belts", "Trousers", "Jackets", "Loafers"],
  Trousers: ["Shirts", "Belts", "Jackets", "Loafers", "Ties"],
  Ties: ["Shirts", "Jackets", "Trousers", "Belts"],
  Belts: ["Trousers", "Shirts", "Jackets", "Loafers"],
  Loafers: ["Trousers", "Belts", "Jackets", "Shirts"],
};

const COLOR_HARMONY_MAP: Record<string, string[]> = {
  Navy: ["White", "Light Blue", "Sand", "Camel", "Burgundy", "Espresso", "Charcoal"],
  Charcoal: ["White", "Light Blue", "Burgundy", "Black", "Slate", "Navy"],
  Camel: ["White", "Light Blue", "Navy", "Espresso", "Olive", "Sand"],
  Espresso: ["Sand", "White", "Camel", "Navy", "Olive", "Light Blue"],
  White: ["Navy", "Charcoal", "Burgundy", "Espresso", "Black", "Olive", "Camel"],
  "Light Blue": ["Navy", "Charcoal", "Sand", "Espresso", "Burgundy", "Camel"],
  Slate: ["White", "Charcoal", "Black", "Burgundy", "Navy"],
  Olive: ["Sand", "Camel", "Espresso", "White", "Navy"],
  Sand: ["Navy", "Espresso", "Olive", "Camel", "White"],
  Black: ["White", "Slate", "Charcoal", "Sand"],
  Burgundy: ["Navy", "Charcoal", "White", "Light Blue", "Espresso"],
};

const STYLE_COMPATIBILITY: Record<string, string[]> = {
  formal: ["formal", "business-casual", "evening"],
  "business-casual": ["business-casual", "formal", "smart-casual"],
  "smart-casual": ["smart-casual", "business-casual"],
  evening: ["evening", "formal"],
};

export function selectComplementaryProducts(
  anchor: ProductDTO,
  catalog: ProductDTO[],
  limit = 4
): ProductDTO[] {
  const targetCategories =
    COMPLEMENTARY_CATEGORY_MAP[anchor.category] ?? ["Shirts", "Trousers", "Belts", "Ties"];
  const compatibleStyles = STYLE_COMPATIBILITY[anchor.styleTag] ?? [anchor.styleTag];
  const harmoniousColors = COLOR_HARMONY_MAP[anchor.color] ?? [];

  // Never recommend the anchor itself or out-of-stock items
  const inStockCandidates = catalog.filter(
    (item) => item.id !== anchor.id && item.slug !== anchor.slug && item.stock > 0
  );

  // Score each candidate deterministically
  const scored = inStockCandidates.map((item) => {
    let score = 0;

    const categoryRank = targetCategories.indexOf(item.category);
    if (categoryRank !== -1) {
      score += (targetCategories.length - categoryRank) * 20;
    } else if (item.category === anchor.category) {
      score -= 50; // Avoid recommending duplicate category
    }

    if (item.styleTag === anchor.styleTag) {
      score += 30;
    } else if (compatibleStyles.includes(item.styleTag)) {
      score += 15;
    }

    if (harmoniousColors.includes(item.color)) {
      score += 20;
    }

    // Slight preference for items with healthy inventory
    if (item.stock > 3) {
      score += 5;
    }

    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Pick at most 1 item per complementary category first for a balanced full outfit
  const selected: ProductDTO[] = [];
  const usedCategories = new Set<string>([anchor.category]);

  for (const entry of scored) {
    if (selected.length >= limit) break;
    if (!usedCategories.has(entry.item.category)) {
      selected.push(entry.item);
      usedCategories.add(entry.item.category);
    }
  }

  // Fill remaining slots if fewer than limit distinct categories exist
  for (const entry of scored) {
    if (selected.length >= limit) break;
    if (!selected.some((s) => s.id === entry.item.id)) {
      selected.push(entry.item);
    }
  }

  return selected;
}

export async function generateOutfitRecommendation(
  anchor: ProductDTO,
  catalog: ProductDTO[]
): Promise<RecommendationResponse> {
  const recommendations = selectComplementaryProducts(anchor, catalog, 4);

  const fallbackNote = buildDeterministicStylistNote(anchor, recommendations);
  const apiKey = getGeminiApiKey();

  if (!apiKey) {
    return {
      recommendations,
      stylistNote: fallbackNote,
      aiPowered: false,
      warning: "GEMINI_API_KEY is not configured — showing curated rule-based styling note.",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const piecesSummary = recommendations
      .map((r) => `- ${r.name} (${r.category}, ${r.color}, ${r.styleTag}, $${r.currentPrice.toFixed(0)})`)
      .join("\n");

    const prompt = `You are the Head Menswear Stylist at Atelier Veloce, a refined modern tailoring house.
A client is viewing: "${anchor.name}" (${anchor.category}, color: ${anchor.color}, fabric: ${anchor.fabric}, style: ${anchor.styleTag}).

We selected these in-stock complementary pieces to complete the outfit:
${piecesSummary}

Write a concise, authoritative 2-3 sentence Stylist Note explaining WHY the textures, color palette, and formality levels of these pieces harmonize together. Mention at least two specific paired items by name. Keep the tone editorial, warm, and crisp—no bullet points, no markdown headings.`;

    const candidates = await getGeminiModelCandidates(ai);
    let text: string | undefined;

    for (const model of candidates.slice(0, 4)) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
        });
        text = response.text?.trim();
        if (text) break;
      } catch (err) {
        if (!isModelNotFoundError(err)) throw err;
      }
    }
    if (!text) {
      return {
        recommendations,
        stylistNote: fallbackNote,
        aiPowered: false,
      };
    }

    return {
      recommendations,
      stylistNote: text,
      aiPowered: true,
    };
  } catch (error) {
    console.warn("Gemini stylist note generation failed, using fallback:", error);
    return {
      recommendations,
      stylistNote: fallbackNote,
      aiPowered: false,
      warning: "Gemini API unavailable — displaying editorial styling note.",
    };
  }
}

function buildDeterministicStylistNote(
  anchor: ProductDTO,
  recommendations: ProductDTO[]
): string {
  if (recommendations.length === 0) {
    return `Pair the ${anchor.name} with clean neutral tailoring to let its ${anchor.color.toLowerCase()} tone and ${anchor.fabric || "fine craftsmanship"} take center stage.`;
  }
  const names = recommendations.slice(0, 3).map((r) => r.name);
  return `The ${anchor.color.toLowerCase()} palette and ${anchor.styleTag} silhouette of the ${anchor.name} balance effortlessly with the ${names.join(", ")}. Together, these complementary textures create a cohesive proportion from collar to cuff.`;
}
