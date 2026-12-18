import { Suspense } from "react";
import { getAllProducts } from "@/lib/store-data";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { products, usingFallback, dbError } = await getAllProducts();

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-6 py-20 text-center text-sm text-zinc-500">
          Loading Atelier Veloce collection...
        </div>
      }
    >
      <StorefrontClient
        initialProducts={products}
        usingFallback={usingFallback}
        dbError={dbError}
      />
    </Suspense>
  );
}
