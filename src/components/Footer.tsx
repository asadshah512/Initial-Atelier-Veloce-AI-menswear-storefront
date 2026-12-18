import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-zinc-200 bg-alabaster/60">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="font-serif text-lg font-semibold tracking-[0.18em] text-charcoal">
            ATELIER VELOCE
          </p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-zinc-600">
            Contemporary luxury menswear engineered with Gemini AI styling intelligence and real-time competitor-aware dynamic pricing.
          </p>
        </div>

        <div className="text-xs text-zinc-600">
          <p className="font-semibold uppercase tracking-[0.14em] text-charcoal">
            Client Services
          </p>
          <ul className="mt-3 space-y-1.5">
            <li>Complimentary Express Shipping over $250</li>
            <li>14-Day Tailored Returns &amp; Exchanges</li>
            <li>
              <Link href="/track-order" className="hover:text-charcoal hover:underline">
                Track Your Order Status
              </Link>
            </li>
          </ul>
        </div>

        <div className="text-xs text-zinc-600">
          <p className="font-semibold uppercase tracking-[0.14em] text-charcoal">
            Platform Architecture
          </p>
          <ul className="mt-3 space-y-1.5">
            <li>
              <Link href="/" className="hover:text-charcoal hover:underline">
                Editorial Storefront
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-charcoal hover:underline">
                Dynamic Pricing Control Center
              </Link>
            </li>
            <li>Next.js App Router · Prisma Postgres · Gemini 2.5 Flash</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
