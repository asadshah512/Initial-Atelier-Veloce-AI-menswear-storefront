import { getAllProducts, getRecentOrders, getRecentPriceLogs } from "@/lib/store-data";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [{ products, usingFallback, dbError }, logs, orders] = await Promise.all([
    getAllProducts(),
    getRecentPriceLogs(50),
    getRecentOrders(50),
  ]);

  return (
    <AdminDashboardClient
      initialProducts={products}
      initialLogs={logs}
      initialOrders={orders}
      usingFallback={usingFallback}
      dbError={dbError}
    />
  );
}
