"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Sparkles,
  TrendingDown,
  Award,
  SlidersHorizontal,
  Database,
  ArrowRight,
} from "lucide-react";
import type { ProductDTO, StoreFilterCategory } from "@/lib/types";
import { ProductImage } from "./ProductImage";

interface StorefrontClientProps {
  initialProducts: ProductDTO[];
  usingFallback: boolean;
  dbError?: string;
}

const CATEGORIES: StoreFilterCategory[] = [
  "All",
  "Jackets",
  "Shirts",
  "Trousers",
  "Accessories",
];

export function StorefrontClient({
  initialProducts,
  usingFallback,
  dbError,
}: StorefrontClientProps) {
  const searchParams = useSearchParams();
  const initialCatParam = searchParams.get("category");

  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [selectedCategory, setSelectedCategory] = useState<StoreFilterCategory>(
    CATEGORIES.includes(initialCatParam as StoreFilterCategory)
      ? (initialCatParam as StoreFilterCategory)
      : "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">("featured");
  const [priceDropsOnly, setPriceDropsOnly] = useState(false);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    const onOrderPlaced = () => {
      fetch("/api/products")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data.products)) {
            setProducts(data.products);
          }
        })
        .catch(() => {});
    };
    window.addEventListener("atelier-order-placed", onOrderPlaced);
    return () => window.removeEventListener("atelier-order-placed", onOrderPlaced);
  }, []);

  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat && CATEGORIES.includes(paramCat as StoreFilterCategory)) {
      setSelectedCategory(paramCat as StoreFilterCategory);
    }
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory !== "All") {
      if (selectedCategory === "Accessories") {
        list = list.filter((p) =>
          ["Ties", "Belts", "Loafers", "Accessories"].includes(p.category)
        );
      } else {
        list = list.filter((p) => p.category === selectedCategory);
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.subCategory.toLowerCase().includes(q) ||
          p.styleTag.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q)
      );
    }

    if (priceDropsOnly) {
      list = list.filter((p) => p.currentPrice < p.basePrice);
    }

    if (sortBy === "price-asc") {
      list.sort((a, b) => a.currentPrice - b.currentPrice);
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => b.currentPrice - a.currentPrice);
    }

    return list;
  }, [products, selectedCategory, searchQuery, sortBy, priceDropsOnly]);

  const discountedCount = products.filter(
    (p) => p.currentPrice < p.basePrice
  ).length;

  return (
    <div>
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-zinc-200 bg-obsidian text-ivory">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] text-brass">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Autumn / Winter Sartorial Edit</span>
            </div>
            <h1 className="mt-5 font-serif text-4xl font-medium leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Architectural Tailoring,{" "}
              <span className="italic text-stone-300">Priced to the Market.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Italian unstructured blazers, two-ply Egyptian cotton shirting, and Goodyear-welted footwear—curated with Gemini AI outfit pairing and live competitor-aware pricing.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-full bg-ivory px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-charcoal transition-all hover:bg-stone-200"
              >
                <span>Explore Collection</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-ivory transition-colors hover:border-brass hover:text-brass"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Live Pricing Engine</span>
              </Link>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-6 text-xs">
              <div>
                <p className="font-serif text-2xl text-ivory">{products.length}</p>
                <p className="mt-0.5 text-zinc-400">Curated Garments</p>
              </div>
              <div>
                <p className="font-serif text-2xl text-brass">{discountedCount}</p>
                <p className="mt-0.5 text-zinc-400">Active Price Drops</p>
              </div>
              <div>
                <p className="font-serif text-2xl text-ivory">14 Days</p>
                <p className="mt-0.5 text-zinc-400">Tailored Returns</p>
              </div>
            </div>
          </div>

          <div className="hidden lg:col-span-5 lg:block">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <ProductImage
                src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80"
                alt="Atelier Veloce Tailored Navy Blazer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian/90 via-obsidian/40 to-transparent p-6">
                <p className="text-[10px] uppercase tracking-[0.2em] text-brass">
                  Signature Piece
                </p>
                <p className="mt-1 font-serif text-xl text-ivory">
                  Milanese Unstructured Navy Blazer
                </p>
                <Link
                  href="/products/milanese-unstructured-navy-blazer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-stone-300 hover:text-white"
                >
                  <span>View Look &amp; AI Pairings</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {usingFallback && (
        <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-center text-xs text-amber-900">
          <span className="inline-flex items-center gap-2 font-medium">
            <Database className="h-3.5 w-3.5" />
            Preview Catalog Active: {dbError ?? "Configure DATABASE_URL in Vercel Environment Variables to enable live PostgreSQL persistence."}
          </span>
        </div>
      )}

      {/* Catalog Controls */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-zinc-200 pb-6 lg:flex-row lg:items-center">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-all ${
                    active
                      ? "bg-charcoal text-ivory shadow-xs"
                      : "border border-zinc-300 bg-white text-zinc-600 hover:border-charcoal hover:text-charcoal"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search blazer, poplin, navy..."
                className="w-full rounded-full border border-zinc-300 bg-white py-2 pl-9 pr-4 text-xs text-charcoal placeholder:text-zinc-400 focus:border-charcoal focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setPriceDropsOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                priceDropsOnly
                  ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                  : "border-zinc-300 bg-white text-zinc-600 hover:border-charcoal"
              }`}
            >
              <TrendingDown className="h-3.5 w-3.5" />
              <span>Price Drops</span>
            </button>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "featured" | "price-asc" | "price-desc")
              }
              aria-label="Sort products"
              className="rounded-full border border-zinc-300 bg-white px-3.5 py-2 text-xs text-charcoal focus:border-charcoal focus:outline-none"
            >
              <option value="featured">Featured Edit</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-serif text-2xl text-charcoal">
              No garments match your filter criteria
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSearchQuery("");
                setPriceDropsOnly(false);
              }}
              className="mt-4 rounded-full border border-charcoal px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-charcoal hover:bg-charcoal hover:text-ivory"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const lowestComp =
                product.competitorPrices.length > 0
                  ? Math.min(...product.competitorPrices.map((c) => c.price))
                  : null;
              const isPriceDropped = product.currentPrice < product.basePrice;
              const isBestMarketPrice =
                lowestComp !== null && product.currentPrice < lowestComp;
              const isLowStock = product.stock > 0 && product.stock <= 3;

              return (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  className="group flex flex-col"
                >
                  <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-alabaster">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Dynamic Pricing Badges */}
                    <div className="absolute left-3 top-3 flex flex-col gap-1.5">
                      {isPriceDropped && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-900/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-emerald-50 backdrop-blur-xs">
                          <TrendingDown className="h-3 w-3" />
                          Price Dropped
                        </span>
                      )}
                      {isBestMarketPrice && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-charcoal/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-ivory backdrop-blur-xs">
                          <Award className="h-3 w-3 text-brass" />
                          Best Market Price
                        </span>
                      )}
                    </div>

                    {product.stock === 0 ? (
                      <span className="absolute bottom-3 left-3 rounded-full bg-red-900/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-red-50 backdrop-blur-xs">
                        Sold Out
                      </span>
                    ) : isLowStock ? (
                      <span className="absolute bottom-3 left-3 rounded-full bg-amber-950/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-amber-100 backdrop-blur-xs">
                        Only {product.stock} Left
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3.5 flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                        <span>{product.subCategory || product.category}</span>
                        <span>{product.styleTag}</span>
                      </div>
                      <h3 className="mt-1 font-serif text-lg font-medium leading-snug text-charcoal transition-colors group-hover:text-brass">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-500">{product.color}</p>
                    </div>

                    <div className="mt-2.5 flex items-baseline justify-between">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-charcoal">
                          ${product.currentPrice.toFixed(0)}
                        </span>
                        {isPriceDropped && (
                          <span className="text-xs text-zinc-400 line-through">
                            ${product.basePrice.toFixed(0)}
                          </span>
                        )}
                      </div>
                      {lowestComp !== null && (
                        <span className="text-[11px] text-zinc-400">
                          Mkt ${lowestComp.toFixed(0)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
