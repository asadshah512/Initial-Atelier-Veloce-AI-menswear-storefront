import { Suspense } from "react";
import { OrderTrackingClient } from "@/components/OrderTrackingClient";

export const dynamic = "force-dynamic";

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-6 py-20 text-center text-sm text-zinc-500">
          Loading order tracking...
        </div>
      }
    >
      <OrderTrackingClient />
    </Suspense>
  );
}
