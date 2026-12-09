import { getAllProducts, getRecentPriceLogs } from "@/lib/store-data";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [{ products, usingFallback }, logs] = await Promise.all([
    getAllProducts(),
    getRecentPriceLogs(50),
  ]);

  return (
    <AdminDashboardClient
      initialProducts={products}
      initialLogs={logs}
      usingFallback={usingFallback}
    />
  );
}
