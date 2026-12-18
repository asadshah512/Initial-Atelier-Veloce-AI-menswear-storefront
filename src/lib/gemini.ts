import { GoogleGenAI } from "@google/genai";

const PREFERRED_MODEL_PATTERNS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-latest",
  "gemini-2.5-flash-lite",
  "gemini-3-flash",
  "gemini-3.0-flash",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-1.5-flash",
  "gemini-2.5-pro",
  "gemini-1.5-pro",
];

const FALLBACK_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-3-flash-preview",
];

const globalForGemini = globalThis as unknown as {
  cachedGeminiModels?: string[];
  cachedGeminiModelsAt?: number;
};

export function getGeminiApiKey(): string | undefined {
  const raw = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!raw || raw === "your-gemini-api-key-here") return undefined;
  return raw;
}

export async function getGeminiModelCandidates(ai: GoogleGenAI): Promise<string[]> {
  const override = process.env.GEMINI_MODEL?.trim();
  const now = Date.now();

  if (
    globalForGemini.cachedGeminiModels &&
    globalForGemini.cachedGeminiModels.length > 0 &&
    globalForGemini.cachedGeminiModelsAt &&
    now - globalForGemini.cachedGeminiModelsAt < 1000 * 60 * 30
  ) {
    return override
      ? [override, ...globalForGemini.cachedGeminiModels.filter((m) => m !== override)]
      : globalForGemini.cachedGeminiModels;
  }

  try {
    const pager = await ai.models.list({ config: { pageSize: 100 } });
    const available: string[] = [];

    for (const model of pager.page ?? []) {
      const rawName = model.name ?? "";
      const id = rawName.replace(/^models\//, "");
      if (!id) continue;

      const lower = id.toLowerCase();
      // Filter to text/chat Gemini models that support generateContent
      if (!lower.includes("gemini")) continue;
      if (
        lower.includes("embedding") ||
        lower.includes("imagen") ||
        lower.includes("veo") ||
        lower.includes("tts") ||
        lower.includes("audio") ||
        lower.includes("image") ||
        lower.includes("robotics") ||
        lower.includes("computer-use") ||
        lower.includes("thinking")
      ) {
        continue;
      }

      if (
        Array.isArray(model.supportedActions) &&
        model.supportedActions.length > 0 &&
        !model.supportedActions.includes("generateContent")
      ) {
        continue;
      }

      available.push(id);
    }

    if (available.length > 0) {
      const ranked: string[] = [];
      for (const pattern of PREFERRED_MODEL_PATTERNS) {
        for (const id of available) {
          if (id === pattern || id.startsWith(pattern)) {
            if (!ranked.includes(id)) ranked.push(id);
          }
        }
      }
      // Include remaining flash models first, then other gemini models
      for (const id of available) {
        if (id.includes("flash") && !ranked.includes(id)) ranked.push(id);
      }
      for (const id of available) {
        if (!ranked.includes(id)) ranked.push(id);
      }

      globalForGemini.cachedGeminiModels = ranked;
      globalForGemini.cachedGeminiModelsAt = now;

      return override ? [override, ...ranked.filter((m) => m !== override)] : ranked;
    }
  } catch (err) {
    console.warn("Could not list Gemini models dynamically:", err);
  }

  return override
    ? [override, ...FALLBACK_CANDIDATES.filter((m) => m !== override)]
    : FALLBACK_CANDIDATES;
}

export function isModelNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return (
    msg.includes("404") ||
    msg.includes("NOT_FOUND") ||
    msg.toLowerCase().includes("is not found") ||
    msg.toLowerCase().includes("not supported for generatecontent")
  );
}
