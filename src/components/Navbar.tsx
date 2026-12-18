"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, SlidersHorizontal, PackageSearch } from "lucide-react";
import { useCart } from "@/context/CartContext";

export function Navbar() {
  const { totalItems, openCart } = useCart();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-ivory/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex flex-col">
            <span className="font-serif text-xl font-semibold tracking-[0.18em] text-charcoal transition-colors group-hover:text-brass sm:text-2xl">
              ATELIER VELOCE
            </span>
            <span className="text-[9px] font-medium uppercase tracking-[0.28em] text-zinc-500">
              Modern Menswear &amp; Tailoring
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/"
              className={`text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                pathname === "/"
                  ? "text-charcoal underline decoration-brass underline-offset-8"
                  : "text-zinc-500 hover:text-charcoal"
              }`}
            >
              Collection
            </Link>
            <Link
              href="/?category=Jackets#catalog"
              className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500 transition-colors hover:text-charcoal"
            >
              Tailoring
            </Link>
            <Link
              href="/?category=Accessories#catalog"
              className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500 transition-colors hover:text-charcoal"
            >
              Accessories
            </Link>
            <Link
              href="/track-order"
              className={`text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                pathname === "/track-order"
                  ? "text-charcoal underline decoration-brass underline-offset-8"
                  : "text-zinc-500 hover:text-charcoal"
              }`}
            >
              Track Order
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4">
          <Link
            href="/track-order"
            aria-label="Track order"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-all md:hidden ${
              pathname === "/track-order"
                ? "border-charcoal bg-charcoal text-ivory"
                : "border-zinc-300 bg-white/70 text-zinc-700 hover:border-charcoal hover:text-charcoal"
            }`}
          >
            <PackageSearch className="h-3.5 w-3.5" />
            <span>Track</span>
          </Link>

          <Link
            href="/admin"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-all ${
              pathname?.startsWith("/admin")
                ? "border-charcoal bg-charcoal text-ivory"
                : "border-zinc-300 bg-white/70 text-zinc-700 hover:border-charcoal hover:text-charcoal"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Pricing Admin</span>
            <span className="sm:hidden">Admin</span>
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label="Open shopping bag"
            className="relative inline-flex items-center gap-2 rounded-full bg-charcoal px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.14em] text-ivory transition-all hover:bg-obsidian"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Bag</span>
            <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brass px-1 text-[10px] font-semibold text-white">
              {totalItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
