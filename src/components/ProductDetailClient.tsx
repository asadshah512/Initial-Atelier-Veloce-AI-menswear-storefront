"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Sparkles,
  TrendingDown,
  Award,
  ShieldCheck,
  Truck,
  RotateCcw,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type { ProductDTO, RecommendationResponse } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { ProductImage } from "./ProductImage";

interface ProductDetailClientProps {
  product: ProductDTO;
}

const SIZES = ["S", "M", "L", "XL"];

export function ProductDetailClient({ product: initialProduct }: ProductDetailClientProps) {
  const { addItem } = useCart();
  const [product, setProduct] = useState<ProductDTO>(initialProduct);
  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [recData, setRecData] = useState<RecommendationResponse | null>(null);
  const [loadingRecs, setLoadingRecs] = useState(true);

  useEffect(() => {
    setProduct(initialProduct);
  }, [initialProduct]);

  useEffect(() => {
    const onOrderPlaced = () => {
      fetch("/api/products")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data.products)) {
            const fresh = (data.products as ProductDTO[]).find(
              (p) => p.slug === initialProduct.slug
            );
            if (fresh) setProduct(fresh);
          }
        })
        .catch(() => {});
    };
    window.addEventListener("atelier-order-placed", onOrderPlaced);
    return () => window.removeEventListener("atelier-order-placed", onOrderPlaced);
  }, [initialProduct.slug]);

  useEffect(() => {
    let active = true;
    setLoadingRecs(true);

    fetch(`/api/recommendations?slug=${encodeURIComponent(product.slug)}`)
      .then((res) => res.json())
      .then((data: RecommendationResponse) => {
        if (active) {
          setRecData(data);
        }
      })
      .catch(() => {
        // Ignore transient network errors
      })
      .finally(() => {
        if (active) setLoadingRecs(false);
      });

    return () => {
      active = false;
    };
  }, [product.slug]);

  const lowestComp =
    product.competitorPrices.length > 0
      ? Math.min(...product.competitorPrices.map((c) => c.price))
      : null;
  const isPriceDropped = product.currentPrice < product.basePrice;
  const isBestMarket = lowestComp !== null && product.currentPrice < lowestComp;
  const inStock = product.stock > 0;

  const handleAddToCart = () => {
    if (!inStock) return;
    addItem(product, selectedSize, 1);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-zinc-500 transition-colors hover:text-charcoal"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Collection</span>
      </Link>

      {/* Main Product Showcase */}
      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-alabaster shadow-sm">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              {isPriceDropped && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900/90 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-emerald-50">
                  <TrendingDown className="h-3.5 w-3.5" />
                  Price Dropped ($
                  {(product.basePrice - product.currentPrice).toFixed(0)} Off)
                </span>
              )}
              {isBestMarket && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-charcoal/90 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ivory">
                  <Award className="h-3.5 w-3.5 text-brass" />
                  Best Market Price
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between lg:col-span-5">
          <div>
            <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500">
              <span>{product.subCategory || product.category}</span>
              <span>·</span>
              <span>{product.styleTag}</span>
            </div>

            <h1 className="mt-2 font-serif text-3xl font-medium leading-tight text-charcoal sm:text-4xl">
              {product.name}
            </h1>

            {/* Dynamic Price Block */}
            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-charcoal">
                ${product.currentPrice.toFixed(2)}
              </span>
              {isPriceDropped && (
                <span className="text-base text-zinc-400 line-through">
                  ${product.basePrice.toFixed(2)}
                </span>
              )}
              {isBestMarket && lowestComp !== null && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                  Save ${(lowestComp - product.currentPrice).toFixed(2)} vs market
                </span>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-zinc-600">
              {product.description}
            </p>

            {/* Details */}
            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-white p-4 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                  Color Palette
                </p>
                <p className="mt-0.5 font-medium text-charcoal">{product.color}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                  Composition
                </p>
                <p className="mt-0.5 font-medium text-charcoal">
                  {product.fabric || "Italian Sartorial Mill"}
                </p>
              </div>
            </div>

            {/* Size Selector */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-[0.14em] text-charcoal">
                  Select Size
                </span>
                <span
                  className={`font-medium ${
                    product.stock <= 3 ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  {inStock
                    ? product.stock <= 3
                      ? `Low Stock — Only ${product.stock} left`
                      : `In Stock (${product.stock} available)`
                    : "Out of Stock"}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-2.5">
                {SIZES.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`rounded-lg border py-2.5 text-xs font-semibold tracking-wider transition-all ${
                        active
                          ? "border-charcoal bg-charcoal text-ivory"
                          : "border-zinc-300 bg-white text-charcoal hover:border-charcoal"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add to Bag CTA */}
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!inStock}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-charcoal py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory transition-all hover:bg-obsidian disabled:cursor-not-allowed disabled:opacity-40"
            >
              {addedFeedback ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Added to Wardrobe Bag</span>
                </>
              ) : (
                <span>
                  {inStock
                    ? `Add to Bag — $${product.currentPrice.toFixed(0)}`
                    : "Currently Sold Out"}
                </span>
              )}
            </button>

            {/* Live Competitor Price Transparency */}
            {product.competitorPrices.length > 0 && (
              <div className="mt-6 rounded-xl border border-zinc-200 bg-alabaster/60 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-charcoal">
                    Live Market Comparison
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    Dynamic Pricing Engine
                  </span>
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-charcoal shadow-2xs">
                    <span>Atelier Veloce (Our Live Price)</span>
                    <span className="text-emerald-800">
                      ${product.currentPrice.toFixed(2)}
                    </span>
                  </div>
                  {product.competitorPrices.map((cp) => (
                    <div
                      key={cp.id}
                      className="flex items-center justify-between px-3 py-1 text-xs text-zinc-600"
                    >
                      <span>{cp.competitorName}</span>
                      <span>${cp.price.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Service Guarantees */}
            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-zinc-200 pt-5 text-[11px] text-zinc-600">
              <div className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 shrink-0 text-brass" />
                <span>Free Ship $250+</span>
              </div>
              <div className="flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 shrink-0 text-brass" />
                <span>14-Day Returns</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brass" />
                <span>Margin Guard</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Complete the Look — AI Complementary Recommendations */}
      <section className="mt-16 border-t border-zinc-200 pt-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Outfit Pairing Engine</span>
            </div>
            <h2 className="mt-1 font-serif text-3xl font-medium text-charcoal">
              Complete the Look
            </h2>
          </div>
          <p className="text-xs text-zinc-500">
            In-stock pieces matched by tailoring rules, formality &amp; color harmony
          </p>
        </div>

        {loadingRecs ? (
          <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-14 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin text-brass" />
            <span>Curating complementary pieces and Gemini stylist note...</span>
          </div>
        ) : recData ? (
          <div className="mt-6 space-y-8">
            {/* Stylist Note Card */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-charcoal">
                  <Sparkles className="h-3.5 w-3.5 text-brass" />
                  {recData.aiPowered
                    ? "Gemini Head Stylist Note"
                    : "Atelier Editorial Stylist Note"}
                </span>
                {recData.warning && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {recData.warning}
                  </span>
                )}
              </div>
              <p className="mt-3 font-serif text-xl italic leading-relaxed text-zinc-700">
                &ldquo;{recData.stylistNote}&rdquo;
              </p>
            </div>

            {/* Paired Items Grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {recData.recommendations.map((item) => (
                <div
                  key={item.id}
                  className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-3 transition-all hover:border-brass hover:shadow-md"
                >
                  <Link href={`/products/${item.slug}`}>
                    <div className="aspect-[3/4] overflow-hidden rounded-lg bg-alabaster">
                      <ProductImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-3">
                      <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                        {item.category} · {item.color}
                      </p>
                      <h3 className="mt-1 font-serif text-base font-medium text-charcoal group-hover:text-brass">
                        {item.name}
                      </h3>
                    </div>
                  </Link>

                  <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3">
                    <span className="text-sm font-semibold text-charcoal">
                      ${item.currentPrice.toFixed(0)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addItem(item, "M", 1)}
                      className="rounded-full bg-charcoal px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-ivory transition-colors hover:bg-brass"
                    >
                      Quick Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
