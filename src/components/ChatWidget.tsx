"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Loader2,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import type { ProductDTO } from "@/lib/types";
import { ProductImage } from "./ProductImage";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  products?: ProductDTO[];
}

const SUGGESTED_PROMPTS = [
  "What pairs well with a navy blazer?",
  "Compare prices on your white poplin shirt",
  "Show me in-stock smart-casual trousers",
  "What is your return & sizing policy?",
];

export function ChatWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [toolStatus, setToolStatus] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [sessionId] = useState<string>(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `sess-${Date.now()}`
  );
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Welcome to Atelier Veloce. I am your personal menswear concierge—ask me about outfit pairings, fabric care, sizing, live stock, or how our dynamic prices compare to the market.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  const currentSlug = pathname?.startsWith("/products/")
    ? pathname.replace("/products/", "").split("/")[0]
    : undefined;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, toolStatus, isOpen]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || isStreaming) return;

    const userMsg: ChatMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
    };

    const assistantId = `assistant-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      { id: assistantId, role: "assistant", content: "", products: [] },
    ]);
    if (!textOverride) setInput("");
    setIsStreaming(true);
    setToolStatus(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          currentSlug,
          messages: nextHistory
            .filter((m) => m.id !== "welcome" && m.content.trim().length > 0)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Unable to reach concierge");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line) as {
              type: string;
              text?: string;
              label?: string;
              message?: string;
              model?: string;
              products?: ProductDTO[];
            };

            if (event.type === "model" && event.model) {
              setWarning(null);
            } else if (event.type === "tool_status" && event.label) {
              setToolStatus(event.label);
            } else if (event.type === "warning" && event.message) {
              setWarning(event.message);
            } else if (event.type === "products" && Array.isArray(event.products)) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, products: event.products } : m
                )
              );
            } else if (event.type === "delta" && event.text) {
              setToolStatus(null);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + event.text }
                    : m
                )
              );
            } else if (event.type === "done") {
              setToolStatus(null);
            }
          } catch {
            // Skip malformed chunks
          }
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content:
                  "I apologize — I had trouble connecting right now. Please try again in a moment.",
              }
            : m
        )
      );
    } finally {
      setIsStreaming(false);
      setToolStatus(null);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Store Concierge"
          className="group flex items-center gap-2.5 rounded-full bg-charcoal px-4 py-3 text-ivory shadow-xl ring-1 ring-white/15 transition-all hover:-translate-y-0.5 hover:bg-obsidian"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brass text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div className="text-left pr-1">
            <p className="text-xs font-medium tracking-wide">AI Style Concierge</p>
            <p className="text-[10px] text-zinc-300">
              {currentSlug ? "Context: This garment" : "Live stock & styling"}
            </p>
          </div>
          <MessageSquare className="h-4 w-4 text-zinc-400 transition-colors group-hover:text-ivory" />
        </button>
      ) : (
        <div className="flex h-[540px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-ivory shadow-2xl sm:w-[400px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-charcoal px-4 py-3.5 text-ivory">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brass text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-serif text-base font-medium tracking-wide">
                  Atelier Concierge
                </h3>
                <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-300">
                  {currentSlug
                    ? `Viewing: ${currentSlug.replace(/-/g, " ").slice(0, 26)}`
                    : "Gemini 2.5 Flash · Live Catalog"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Minimize concierge"
              className="rounded-full p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {warning && (
            <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{warning}</span>
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "rounded-br-sm bg-charcoal text-ivory"
                      : "rounded-bl-sm border border-zinc-200 bg-white text-zinc-800 shadow-xs"
                  }`}
                >
                  {msg.content || (
                    <span className="inline-flex items-center gap-1.5 text-zinc-400">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Thinking...
                    </span>
                  )}
                </div>

                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2 grid w-full max-w-[92%] grid-cols-1 gap-2">
                    {msg.products.map((prod) => (
                      <Link
                        key={prod.id}
                        href={`/products/${prod.slug}`}
                        className="group flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white p-2 transition-all hover:border-brass hover:shadow-sm"
                      >
                        <div className="h-12 w-10 shrink-0 overflow-hidden rounded-md bg-alabaster">
                          <ProductImage
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-charcoal group-hover:text-brass">
                            {prod.name}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                            <span className="font-semibold text-charcoal">
                              ${prod.currentPrice.toFixed(0)}
                            </span>
                            {prod.currentPrice < prod.basePrice && (
                              <span className="text-zinc-400 line-through">
                                ${prod.basePrice.toFixed(0)}
                              </span>
                            )}
                            <span className="text-zinc-500">· {prod.stock} left</span>
                          </div>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-400 group-hover:text-brass" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {toolStatus && (
              <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                <Loader2 className="h-3 w-3 animate-spin text-brass" />
                <span>{toolStatus}</span>
              </div>
            )}
          </div>

          {/* Quick prompts */}
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 border-t border-zinc-200/70 bg-alabaster/50 px-3 py-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  disabled={isStreaming}
                  className="rounded-full border border-zinc-300 bg-white px-2.5 py-1 text-[10px] font-medium text-zinc-700 transition-colors hover:border-charcoal hover:text-charcoal disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-zinc-200 bg-white px-3 py-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about fit, pairings, or live pricing..."
              className="flex-1 bg-transparent text-xs text-charcoal placeholder:text-zinc-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              aria-label="Send message"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-charcoal text-ivory transition-colors hover:bg-obsidian disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
