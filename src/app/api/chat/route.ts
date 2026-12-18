import { NextRequest } from "next/server";
import { GoogleGenAI, Type, type Content, type FunctionDeclaration } from "@google/genai";
import { getAllProducts } from "@/lib/store-data";
import { selectComplementaryProducts } from "@/lib/recommendations";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { getGeminiApiKey, getGeminiModelCandidates, isModelNotFoundError } from "@/lib/gemini";
import type { ProductDTO } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

const STORE_POLICIES = `
STORE POLICIES & SIZING GUIDE (Atelier Veloce Menswear):
- Complimentary Express Shipping on all orders over $250; flat $15 courier delivery otherwise (2-3 business days).
- 14-Day Tailored Returns: Unworn garments with tags intact may be returned or exchanged free of charge within 14 days of delivery.
- Sizing Guide:
  * S (Chest 36-38" / Jacket 36-38R / Waist 29-30")
  * M (Chest 39-41" / Jacket 38-40R / Waist 31-32")
  * L (Chest 42-44" / Jacket 42R / Waist 33-34")
  * XL (Chest 45-47" / Jacket 44-46R / Waist 35-36")
  * Tailoring note: Italian unstructured blazers run slightly trim; size up if between sizes or layering over heavy knitwear.
`;

const chatTools: FunctionDeclaration[] = [
  {
    name: "search_catalog",
    description:
      "Search the live Atelier Veloce menswear catalog for products, current dynamic prices, colors, and live stock availability.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "Keyword such as blazer, white shirt, linen, loafers, burgundy, etc.",
        },
        category: {
          type: Type.STRING,
          description: "Optional category: Jackets, Shirts, Trousers, Ties, Belts, Loafers",
        },
        maxPrice: {
          type: Type.NUMBER,
          description: "Optional maximum price in USD",
        },
        inStockOnly: {
          type: Type.BOOLEAN,
          description: "If true, exclude out-of-stock products",
        },
      },
    },
  },
  {
    name: "compare_competitor_prices",
    description:
      "Compare Atelier Veloce's current dynamic price against tracked luxury menswear competitors (Savile & Co., Mr. Porter, SuitSupply, Nordstrom Men) for a specific product.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        productQuery: {
          type: Type.STRING,
          description: "Product name or slug to compare",
        },
      },
      required: ["productQuery"],
    },
  },
  {
    name: "recommend_outfit",
    description:
      "Get 3 to 4 in-stock complementary menswear items that pair cleanly with a given garment based on tailoring rules and color harmony.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        productQuery: {
          type: Type.STRING,
          description: "Anchor product name or slug",
        },
      },
      required: ["productQuery"],
    },
  },
  {
    name: "track_order",
    description:
      "Look up live fulfillment status and items for a customer order using the orderNumber (e.g. AV-123456-789) and optionally customerEmail.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        orderNumber: {
          type: Type.STRING,
          description: "Order number such as AV-123456-789",
        },
        email: {
          type: Type.STRING,
          description: "Optional customer confirmation email address",
        },
      },
      required: ["orderNumber"],
    },
  },
];

function findProductByQuery(catalog: ProductDTO[], query: string): ProductDTO | undefined {
  const q = query.trim().toLowerCase();
  return (
    catalog.find((p) => p.slug.toLowerCase() === q) ??
    catalog.find((p) => p.name.toLowerCase().includes(q)) ??
    catalog.find(
      (p) =>
        p.color.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    )
  );
}

async function executeChatTool(
  name: string,
  args: Record<string, unknown>,
  catalog: ProductDTO[]
): Promise<{ result: Record<string, unknown>; matchedProducts: ProductDTO[] }> {
  if (name === "search_catalog") {
    const query = String(args.query ?? "").toLowerCase().trim();
    const category = String(args.category ?? "").toLowerCase().trim();
    const maxPrice = typeof args.maxPrice === "number" ? args.maxPrice : undefined;
    const inStockOnly = args.inStockOnly !== false;

    const matches = catalog
      .filter((item) => {
        if (inStockOnly && item.stock <= 0) return false;
        if (maxPrice !== undefined && item.currentPrice > maxPrice) return false;
        if (category && !item.category.toLowerCase().includes(category)) return false;
        if (query) {
          const hay = `${item.name} ${item.category} ${item.subCategory} ${item.color} ${item.styleTag} ${item.fabric} ${item.description}`.toLowerCase();
          const tokens = query.split(/\s+/).filter(Boolean);
          return tokens.some((tok) => hay.includes(tok));
        }
        return true;
      })
      .slice(0, 4);

    return {
      result: {
        count: matches.length,
        items: matches.map((m) => ({
          name: m.name,
          slug: m.slug,
          category: m.category,
          color: m.color,
          styleTag: m.styleTag,
          currentPrice: m.currentPrice,
          basePrice: m.basePrice,
          stock: m.stock,
        })),
      },
      matchedProducts: matches,
    };
  }

  if (name === "compare_competitor_prices") {
    const productQuery = String(args.productQuery ?? "");
    const product = findProductByQuery(catalog, productQuery);
    if (!product) {
      return {
        result: { found: false, message: `No product matched "${productQuery}".` },
        matchedProducts: [],
      };
    }

    const competitors = product.competitorPrices.map((cp) => ({
      competitor: cp.competitorName,
      price: cp.price,
    }));
    const lowestCompetitor =
      competitors.length > 0 ? Math.min(...competitors.map((c) => c.price)) : null;

    return {
      result: {
        found: true,
        product: product.name,
        slug: product.slug,
        ourPrice: product.currentPrice,
        basePrice: product.basePrice,
        lowestCompetitorPrice: lowestCompetitor,
        savingsVsLowest:
          lowestCompetitor !== null
            ? Math.round((lowestCompetitor - product.currentPrice) * 100) / 100
            : 0,
        competitors,
      },
      matchedProducts: [product],
    };
  }

  if (name === "recommend_outfit") {
    const productQuery = String(args.productQuery ?? "");
    const anchor = findProductByQuery(catalog, productQuery);
    if (!anchor) {
      return {
        result: { found: false, message: `No anchor product matched "${productQuery}".` },
        matchedProducts: [],
      };
    }
    const pairings = selectComplementaryProducts(anchor, catalog, 4);
    return {
      result: {
        anchor: { name: anchor.name, slug: anchor.slug, color: anchor.color },
        recommendations: pairings.map((p) => ({
          name: p.name,
          slug: p.slug,
          category: p.category,
          color: p.color,
          currentPrice: p.currentPrice,
          stock: p.stock,
        })),
      },
      matchedProducts: pairings,
    };
  }

  if (name === "track_order") {
    const orderNumber = String(args.orderNumber ?? "").trim().toUpperCase();
    const email = String(args.email ?? "").trim().toLowerCase();
    if (!orderNumber) {
      return {
        result: {
          found: false,
          message: "Ask the customer for their order number (e.g. AV-123456-789) or direct them to /track-order.",
        },
        matchedProducts: [],
      };
    }
    if (!isDatabaseConfigured()) {
      return {
        result: { found: false, message: "Order database is not connected." },
        matchedProducts: [],
      };
    }
    try {
      const order = await prisma.order.findFirst({
        where: {
          orderNumber: { equals: orderNumber, mode: "insensitive" },
          ...(email ? { customerEmail: { equals: email, mode: "insensitive" } } : {}),
        },
        include: { items: true },
      });
      if (!order) {
        return {
          result: {
            found: false,
            message: `No order matched ${orderNumber}${email ? ` for ${email}` : ""}. Suggest checking /track-order.`,
          },
          matchedProducts: [],
        };
      }
      return {
        result: {
          found: true,
          orderNumber: order.orderNumber,
          status: order.status,
          total: order.total,
          placedAt: order.createdAt.toISOString(),
          updatedAt: order.updatedAt.toISOString(),
          trackingUrl: `/track-order?orderNumber=${encodeURIComponent(order.orderNumber)}`,
          items: order.items.map((i) => ({
            name: i.name,
            size: i.size,
            quantity: i.quantity,
            price: i.price,
          })),
        },
        matchedProducts: [],
      };
    } catch {
      return {
        result: { found: false, message: "Unable to query order tracking right now." },
        matchedProducts: [],
      };
    }
  }

  return { result: { error: `Unknown tool: ${name}` }, matchedProducts: [] };
}

async function buildSmartFallbackReply(
  query: string,
  activeProduct: ProductDTO | undefined,
  catalog: ProductDTO[]
): Promise<{ text: string; products: ProductDTO[] }> {
  const q = query.toLowerCase();

  // Check if user is asking about a specific order number like AV-735837-354
  const orderMatch = query.match(/\bAV-\d{4,8}-\d{2,4}\b/i);
  if (orderMatch) {
    const orderNum = orderMatch[0].toUpperCase();
    const orderExec = await executeChatTool("track_order", { orderNumber: orderNum }, catalog);
    const res = orderExec.result as {
      found?: boolean;
      orderNumber?: string;
      status?: string;
      total?: number;
      placedAt?: string;
      items?: { name: string; size: string; quantity: number }[];
    };
    if (res.found && res.orderNumber) {
      const itemsText = (res.items ?? [])
        .map((i) => `${i.name} (${i.size}) × ${i.quantity}`)
        .join(", ");
      return {
        text: `Order #${res.orderNumber} is currently **${res.status}** (${itemsText} · Total $${Number(
          res.total ?? 0
        ).toFixed(2)}, placed ${new Date(
          res.placedAt ?? Date.now()
        ).toLocaleDateString()}). You can view the full 4-step fulfillment timeline on the Track Order page (/track-order).`,
        products: [],
      };
    }
    return {
      text: `I could not find an order matching #${orderNum}. Please verify your order number and email on the Track Order page (/track-order).`,
      products: [],
    };
  }

  if (q.includes("track") || (q.includes("order") && q.includes("status"))) {
    return {
      text: "You can check live fulfillment progress anytime on our Track Order page (/track-order) using your order number (e.g. AV-...) and confirmation email, or share your order number right here.",
      products: [],
    };
  }

  if (q.includes("return") || q.includes("ship") || q.includes("size") || q.includes("sizing")) {
    return {
      text: "We offer complimentary express shipping on orders over $250 (otherwise $15 flat courier, 2–3 business days) and 14-day free tailored returns. Sizing runs S (Chest 36–38\"), M (39–41\"), L (42–44\"), and XL (45–47\").",
      products: activeProduct ? [activeProduct] : [],
    };
  }

  const matched = catalog
    .filter((item) => {
      if (item.stock <= 0) return false;
      const hay = `${item.name} ${item.category} ${item.subCategory} ${item.color} ${item.styleTag} ${item.fabric} ${item.description}`.toLowerCase();
      const tokens = q.split(/\s+/).filter(Boolean);
      return tokens.some((tok) => hay.includes(tok));
    })
    .slice(0, 4);
  const target = activeProduct ?? matched[0];

  if ((q.includes("pair") || q.includes("match") || q.includes("outfit") || q.includes("wear")) && target) {
    const recs = selectComplementaryProducts(target, catalog, 3);
    return {
      text: `To complement the ${target.name} ($${target.currentPrice.toFixed(0)}), I recommend pairing it with ${recs.map((r) => `${r.name} ($${r.currentPrice.toFixed(0)})`).join(", ")}.`,
      products: recs,
    };
  }

  if ((q.includes("price") || q.includes("compare") || q.includes("market") || q.includes("cheaper")) && target) {
    const comps = target.competitorPrices;
    const lowestComp = comps.length > 0 ? Math.min(...comps.map((c) => c.price)) : null;
    const compSummary = comps.map((c) => `${c.competitorName} at $${c.price.toFixed(0)}`).join(", ");
    const diffText =
      lowestComp !== null && target.currentPrice < lowestComp
        ? `saving you $${(lowestComp - target.currentPrice).toFixed(0)} vs. the lowest competitor`
        : "priced competitively within our quality margin guardrails";
    return {
      text: `Our ${target.name} is currently $${target.currentPrice.toFixed(2)} (${target.stock} in stock)${compSummary ? ` compared against ${compSummary}` : ""} — ${diffText}.`,
      products: [target],
    };
  }

  if (matched.length > 0) {
    return {
      text: `Here are the live in-stock pieces matching your request: ${matched
        .map((m) => `${m.name} ($${m.currentPrice.toFixed(0)}, ${m.stock} left)`)
        .join(", ")}.`,
      products: matched,
    };
  }

  const fallbackProducts = activeProduct
    ? selectComplementaryProducts(activeProduct, catalog, 3)
    : catalog.slice(0, 3);

  return {
    text: activeProduct
      ? `You are viewing the ${activeProduct.name} ($${activeProduct.currentPrice.toFixed(0)}, ${activeProduct.stock} in stock). Here are three complementary pieces from our live catalog.`
      : `Here are three featured pieces from our live menswear catalog. Ask about any garment's price comparison, stock, or outfit pairings.`,
    products: fallbackProducts,
  };
}

async function persistChatTurn(
  sessionId: string | undefined,
  currentSlug: string | undefined,
  userMessage: string,
  assistantMessage: string
) {
  if (!isDatabaseConfigured() || !assistantMessage.trim()) return;
  try {
    let activeSessionId = sessionId;
    if (!activeSessionId) {
      const created = await prisma.chatSession.create({
        data: { currentSlug: currentSlug ?? null },
      });
      activeSessionId = created.id;
    } else {
      await prisma.chatSession.upsert({
        where: { id: activeSessionId },
        update: { currentSlug: currentSlug ?? null },
        create: { id: activeSessionId, currentSlug: currentSlug ?? null },
      });
    }

    await prisma.chatMessage.createMany({
      data: [
        { sessionId: activeSessionId, role: "user", content: userMessage },
        { sessionId: activeSessionId, role: "assistant", content: assistantMessage },
      ],
    });
  } catch {
    // Non-blocking analytics persistence
  }
}

export async function POST(request: NextRequest) {
  const encoder = new TextEncoder();

  try {
    const body = await request.json();
    const messages = (body?.messages ?? []) as IncomingMessage[];
    const currentSlug = body?.currentSlug as string | undefined;
    const sessionId = body?.sessionId as string | undefined;

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "messages array is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { products: catalog } = await getAllProducts();
    const activeProduct = currentSlug
      ? catalog.find((p) => p.slug === currentSlug)
      : undefined;

    const lastUserMessage = messages[messages.length - 1]?.content ?? "";

    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      // Graceful fallback stream when API key is missing
      const matched = activeProduct
        ? selectComplementaryProducts(activeProduct, catalog, 3)
        : catalog.slice(0, 3);

      const fallbackReply = activeProduct
        ? `Welcome to Atelier Veloce. You are currently viewing the **${activeProduct.name}** ($${activeProduct.currentPrice.toFixed(0)}, ${activeProduct.stock} in stock). Note: \`GEMINI_API_KEY\` is not configured yet, so live AI reasoning is in offline preview mode — I've highlighted three complementary pieces below that pair well with its ${activeProduct.color.toLowerCase()} palette.`
        : `Welcome to Atelier Veloce. \`GEMINI_API_KEY\` is not configured in your environment yet, so I'm running in offline preview mode. You can still browse our catalog below, and enjoy complimentary express shipping over $250 with 14-day tailored returns.`;

      const stream = new ReadableStream({
        start(controller) {
          const send = (obj: Record<string, unknown>) =>
            controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
          send({
            type: "warning",
            message: "GEMINI_API_KEY missing — running offline concierge fallback.",
          });
          send({ type: "products", products: matched });
          send({ type: "delta", text: fallbackReply });
          send({ type: "done" });
          controller.close();
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      });
    }

    const catalogSnapshot = catalog
      .map(
        (p) =>
          `- ${p.name} [slug:${p.slug}] | ${p.category} (${p.styleTag}, ${p.color}) | $${p.currentPrice.toFixed(2)} (base $${p.basePrice.toFixed(2)}) | stock: ${p.stock}`
      )
      .join("\n");

    const systemInstruction = `You are the Atelier Veloce Store Concierge — a knowledgeable, refined luxury menswear advisor.
Your goal is to help customers with sizing, fabric care, outfit pairings, live stock, and competitive price transparency.

${STORE_POLICIES}

CURRENTLY VIEWED PAGE CONTEXT:
${
  activeProduct
    ? `Customer is currently viewing: "${activeProduct.name}" (slug: ${activeProduct.slug}, category: ${activeProduct.category}, color: ${activeProduct.color}, fabric: ${activeProduct.fabric}, currentPrice: $${activeProduct.currentPrice.toFixed(2)}, stock: ${activeProduct.stock}).`
    : "Customer is browsing the main Atelier Veloce storefront."
}

LIVE CATALOG SNAPSHOT:
${catalogSnapshot}

INSTRUCTIONS:
- Use your tools (search_catalog, compare_competitor_prices, recommend_outfit, track_order) whenever the customer asks about availability, pricing comparisons, product searches, outfit pairings, or tracking an existing order!
- For order tracking, if they don't provide both their order number (e.g. AV-...) and confirmation email, ask for them or point them to the Track Order page (/track-order).
- Never invent stock counts, prices, order statuses, or SKUs outside the live catalog/database.
- Keep responses concise, tailored, and helpful (2-4 sentences unless detailed comparison is requested).`;

    // Gemini API requires contents to start with a 'user' turn and alternate user/model
    const rawContents: Content[] = messages
      .filter((m) => m.content && m.content.trim().length > 0)
      .slice(-12)
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content.trim() }],
      }));

    while (rawContents.length > 0 && rawContents[0].role !== "user") {
      rawContents.shift();
    }

    const contents: Content[] = [];
    for (const turn of rawContents) {
      const prev = contents[contents.length - 1];
      if (prev && prev.role === turn.role && prev.parts && turn.parts) {
        prev.parts.push(...turn.parts);
      } else {
        contents.push(turn);
      }
    }

    if (contents.length === 0) {
      return new Response(JSON.stringify({ error: "A user message is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const stream = new ReadableStream({
      async start(controller) {
        const send = (obj: Record<string, unknown>) =>
          controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));

        let fullAssistantText = "";
        const surfacedProducts = new Map<string, ProductDTO>();

        try {
          const candidates = await getGeminiModelCandidates(ai);
          let activeModel = candidates[0] ?? "gemini-2.5-flash";
          let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
          let lastModelError: unknown;

          for (const model of candidates.slice(0, 5)) {
            try {
              response = await ai.models.generateContent({
                model,
                contents,
                config: {
                  systemInstruction,
                  tools: [{ functionDeclarations: chatTools }],
                  temperature: 0.4,
                },
              });
              activeModel = model;
              break;
            } catch (err) {
              lastModelError = err;
              if (!isModelNotFoundError(err)) {
                throw err;
              }
            }
          }

          if (!response) {
            throw lastModelError ?? new Error("No available Gemini model responded.");
          }

          send({ type: "model", model: activeModel });

          const functionCalls = response.functionCalls;
          if (!functionCalls || functionCalls.length === 0) {
            const directText = response.text ?? "";
            if (directText) {
              fullAssistantText = directText;
              const chunks = directText.match(/[\s\S]{1,36}/g) ?? [directText];
              for (const chunk of chunks) {
                send({ type: "delta", text: chunk });
              }
            }
            send({ type: "done" });
            await persistChatTurn(sessionId, currentSlug, lastUserMessage, fullAssistantText);
            controller.close();
            return;
          }

          const modelContent = response.candidates?.[0]?.content;
          if (modelContent) {
            contents.push(modelContent);
          }

          send({ type: "tool_status", label: "Checking live catalog, pricing & orders..." });

          const responseParts = await Promise.all(
            functionCalls.map(async (call) => {
              const exec = await executeChatTool(
                call.name ?? "",
                (call.args ?? {}) as Record<string, unknown>,
                catalog
              );
              for (const prod of exec.matchedProducts) {
                surfacedProducts.set(prod.id, prod);
              }
              return {
                functionResponse: {
                  ...(call.id ? { id: call.id } : {}),
                  name: call.name ?? "",
                  response: exec.result,
                },
              };
            })
          );

          contents.push({
            role: "user",
            parts: responseParts,
          });

          if (surfacedProducts.size > 0) {
            send({
              type: "products",
              products: Array.from(surfacedProducts.values()).slice(0, 4),
            });
          }

          // Stream final natural-language answer using the verified working model
          const streamResult = await ai.models.generateContentStream({
            model: activeModel,
            contents,
            config: {
              systemInstruction,
              temperature: 0.4,
            },
          });

          for await (const chunk of streamResult) {
            const deltaText = chunk.text;
            if (deltaText) {
              fullAssistantText += deltaText;
              send({ type: "delta", text: deltaText });
            }
          }

          send({ type: "done" });
          await persistChatTurn(sessionId, currentSlug, lastUserMessage, fullAssistantText);
          controller.close();
        } catch (err) {
          console.error("Gemini chat stream error:", err);
          const fallback = await buildSmartFallbackReply(lastUserMessage, activeProduct, catalog);
          const errDetail = err instanceof Error ? err.message : "Gemini request failed";
          send({
            type: "warning",
            message: `Live AI unavailable (${errDetail.slice(0, 90)}) — showing catalog concierge fallback.`,
          });
          if (fallback.products.length > 0) {
            send({ type: "products", products: fallback.products });
          }
          send({ type: "delta", text: fallback.text });
          send({ type: "done" });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("POST /api/chat error:", error);
    return new Response(JSON.stringify({ error: "Chat service error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
