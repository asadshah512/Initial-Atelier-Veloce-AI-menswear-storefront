"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  RefreshCw,
  Shuffle,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Activity,
  DollarSign,
  Package,
  Pencil,
  Check,
  X,
  Plus,
  Trash2,
  ImageIcon,
} from "lucide-react";
import type {
  OrderDTO,
  OrderStatus,
  PriceLogDTO,
  ProductDTO,
  RepriceRunResponse,
} from "@/lib/types";
import { computeMinMarginFloor } from "@/lib/pricing";
import { ProductFormModal } from "./ProductFormModal";

interface AdminDashboardClientProps {
  initialProducts: ProductDTO[];
  initialLogs: PriceLogDTO[];
  initialOrders: OrderDTO[];
  usingFallback: boolean;
  dbError?: string;
}

const ORDER_STATUSES: OrderStatus[] = [
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

export function AdminDashboardClient({
  initialProducts,
  initialLogs,
  initialOrders,
  usingFallback: initialUsingFallback,
  dbError: initialDbError,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [usingDefaultPin, setUsingDefaultPin] = useState(false);

  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [logs, setLogs] = useState<PriceLogDTO[]>(initialLogs);
  const [orders, setOrders] = useState<OrderDTO[]>(initialOrders);
  const [usingFallback, setUsingFallback] = useState<boolean>(initialUsingFallback);
  const [dbError, setDbError] = useState<string | undefined>(initialDbError);
  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [busyAction, setBusyAction] = useState<
    "simulate" | "reprice" | "setup" | null
  >(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStock, setDraftStock] = useState<string>("");
  const [draftPrice, setDraftPrice] = useState<string>("");
  const [draftCap, setDraftCap] = useState<string>("");
  const [draftAutoPricing, setDraftAutoPricing] = useState<boolean>(true);
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalProduct, setModalProduct] = useState<ProductDTO | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setAuthenticated(true);
        setUsingDefaultPin(Boolean(data.usingDefaultPasscode));
      } else {
        setAuthError(data.error ?? "Invalid passcode");
      }
    } catch {
      setAuthError("Unable to verify passcode");
    }
  };

  const refreshData = async () => {
    const [prodRes, logRes, ordRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/pricing/logs?limit=50", {
        headers: { "x-admin-passcode": passcode },
      }),
      fetch("/api/orders", {
        headers: { "x-admin-passcode": passcode },
      }),
    ]);
    if (prodRes.ok) {
      const prodData = await prodRes.json();
      if (Array.isArray(prodData.products)) setProducts(prodData.products);
      setUsingFallback(Boolean(prodData.usingFallback));
      setDbError(prodData.dbError);
    }
    if (logRes.ok) {
      const logData = await logRes.json();
      if (Array.isArray(logData.logs)) setLogs(logData.logs);
    }
    if (ordRes.ok) {
      const ordData = await ordRes.json();
      if (Array.isArray(ordData.orders)) setOrders(ordData.orders);
    }
  };

  const handleInitializeDatabase = async () => {
    setBusyAction("setup");
    setBannerMessage(null);
    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "x-admin-passcode": passcode },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Database initialization failed");
      }
      await refreshData();
      setBannerMessage({
        type: "success",
        text: `PostgreSQL connected & synced (${data.productCount} SKUs active).`,
      });
    } catch (err) {
      setBannerMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Database setup failed",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({ orderId, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to update order status");
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    } catch (err) {
      setBannerMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to update order status",
      });
    }
  };

  const handleSimulateMarket = async () => {
    setBusyAction("simulate");
    setBannerMessage(null);
    try {
      const res = await fetch("/api/pricing/simulate", {
        method: "POST",
        headers: { "x-admin-passcode": passcode },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Simulation failed");
      }
      await refreshData();
      const summary = data.repriceSummary as RepriceRunResponse;
      setBannerMessage({
        type: "success",
        text: `Simulated ${data.competitorsUpdated} competitor feeds and repriced ${summary.updated} of ${summary.processed} SKUs.`,
      });
    } catch (err) {
      setBannerMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to simulate market change",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleManualReprice = async () => {
    setBusyAction("reprice");
    setBannerMessage(null);
    try {
      const res = await fetch("/api/pricing/reprice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Repricing failed");
      }
      await refreshData();
      const summary = data as RepriceRunResponse;
      setBannerMessage({
        type: "success",
        text: `Smart Repricing complete: ${summary.updated} price adjustments applied, ${summary.skipped} held within optimal guardrails.`,
      });
    } catch (err) {
      setBannerMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to run repricing engine",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const openAddProductModal = () => {
    setModalProduct(null);
    setModalOpen(true);
  };

  const openEditProductModal = (product: ProductDTO) => {
    setModalProduct(product);
    setModalOpen(true);
  };

  const handleProductSaved = async (
    saved: ProductDTO,
    mode: "create" | "edit"
  ) => {
    if (mode === "create") {
      setProducts((prev) => [saved, ...prev]);
      setBannerMessage({
        type: "success",
        text: `Published "${saved.name}" ($${saved.currentPrice.toFixed(2)}, ${saved.stock} units) to your storefront.`,
      });
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === saved.id ? saved : p))
      );
      setBannerMessage({
        type: "success",
        text: `Updated "${saved.name}" details, image, and pricing.`,
      });
    }
    await refreshData();
    router.refresh();
  };

  const handleDeleteProduct = async (product: ProductDTO) => {
    if (!window.confirm(`Delete "${product.name}" from the catalog?`)) {
      return;
    }
    setBannerMessage(null);
    try {
      const res = await fetch(
        `/api/products?productId=${encodeURIComponent(product.id)}`,
        {
          method: "DELETE",
          headers: { "x-admin-passcode": passcode },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to delete product");
      }
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      router.refresh();
      setBannerMessage({
        type: "success",
        text: `Removed "${product.name}" from catalog.`,
      });
    } catch (err) {
      setBannerMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Could not delete product",
      });
    }
  };

  const startEditingRow = (product: ProductDTO) => {
    setEditingId(product.id);
    setDraftStock(String(product.stock));
    setDraftPrice(product.currentPrice.toFixed(2));
    setDraftCap(product.maxPriceCap.toFixed(0));
    setDraftAutoPricing(product.autoPricingEnabled);
    setBannerMessage(null);
  };

  const cancelEditingRow = () => {
    setEditingId(null);
  };

  const saveEditingRow = async (product: ProductDTO) => {
    const parsedStock = Number(draftStock);
    const parsedPrice = Number(draftPrice);
    const parsedCap = Number(draftCap);

    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setBannerMessage({ type: "error", text: "Stock units must be 0 or greater." });
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setBannerMessage({ type: "error", text: "Price must be greater than $0." });
      return;
    }
    if (!Number.isFinite(parsedCap) || parsedCap <= 0) {
      setBannerMessage({ type: "error", text: "Max price cap must be greater than $0." });
      return;
    }

    setSavingRowId(product.id);
    setBannerMessage(null);

    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({
          productId: product.id,
          stock: Math.floor(parsedStock),
          currentPrice: parsedPrice,
          maxPriceCap: parsedCap,
          autoPricingEnabled: draftAutoPricing,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to update SKU");
      }

      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? (data.product as ProductDTO) : p))
      );
      setEditingId(null);
      await refreshData();
      router.refresh();
      setBannerMessage({
        type: "success",
        text: `Updated ${product.name}: $${parsedPrice.toFixed(2)}, ${Math.floor(parsedStock)} units, ${draftAutoPricing ? "ACTIVE" : "PAUSED"}.`,
      });
    } catch (err) {
      setBannerMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save changes",
      });
    } finally {
      setSavingRowId(null);
    }
  };

  const toggleAutoPricing = async (product: ProductDTO) => {
    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({
          productId: product.id,
          autoPricingEnabled: !product.autoPricingEnabled,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to update SKU");
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, autoPricingEnabled: !p.autoPricingEnabled }
            : p
        )
      );
    } catch (err) {
      setBannerMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to update auto-pricing toggle",
      });
    }
  };

  const kpis = useMemo(() => {
    const autoCount = products.filter((p) => p.autoPricingEnabled).length;
    const avgMargin =
      products.length > 0
        ? products.reduce(
            (sum, p) => sum + ((p.currentPrice - p.costPrice) / p.currentPrice) * 100,
            0
          ) / products.length
        : 0;
    const lowStockCount = products.filter((p) => p.stock <= 3).length;
    const beatingMarketCount = products.filter((p) => {
      if (p.competitorPrices.length === 0) return false;
      const minComp = Math.min(...p.competitorPrices.map((c) => c.price));
      return p.currentPrice <= minComp;
    }).length;
    return { autoCount, avgMargin, lowStockCount, beatingMarketCount };
  }, [products]);

  const filteredLogs = useMemo(() => {
    if (selectedSlug === "all") return logs;
    return logs.filter((l) => l.productSlug === selectedSlug);
  }, [logs, selectedSlug]);

  // Build SVG chart points from recent logs (chronological order)
  const chartLogs = useMemo(() => {
    const ordered = [...filteredLogs].slice(0, 16).reverse();
    return ordered;
  }, [filteredLogs]);

  if (!authenticated) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
        <form
          onSubmit={handleLogin}
          className="w-full rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-charcoal text-ivory">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-medium text-charcoal">
            Pricing Control Center
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
            Enter your <code className="rounded bg-alabaster px-1 py-0.5">ADMIN_PASSCODE</code> to manage competitor feeds, margin floors, and dynamic repricing rules.
          </p>

          <div className="mt-6">
            <label
              htmlFor="admin-passcode"
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-600"
            >
              Admin PIN / Passcode
            </label>
            <input
              id="admin-passcode"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode (default demo: 1234)"
              required
              className="mt-2 w-full rounded-xl border border-zinc-300 bg-ivory px-4 py-3 text-sm text-charcoal focus:border-charcoal focus:outline-none"
            />
          </div>

          {authError && (
            <p className="mt-3 text-xs font-medium text-red-600">{authError}</p>
          )}

          <button
            type="submit"
            className="mt-5 w-full rounded-full bg-charcoal py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-obsidian"
          >
            Unlock Dashboard
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 lg:flex-row lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brass">
            <Activity className="h-3.5 w-3.5" />
            <span>Dynamic Pricing Engine · Guardrail Protected</span>
          </div>
          <h1 className="mt-1 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
            Seller Pricing &amp; Market Intelligence
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openAddProductModal}
            disabled={busyAction !== null || usingFallback}
            className="inline-flex items-center gap-2 rounded-full bg-brass px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-all hover:bg-charcoal disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </button>

          <button
            type="button"
            onClick={handleSimulateMarket}
            disabled={busyAction !== null || usingFallback}
            className="inline-flex items-center gap-2 rounded-full border border-charcoal bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal transition-all hover:bg-alabaster disabled:opacity-50"
          >
            <Shuffle
              className={`h-3.5 w-3.5 ${
                busyAction === "simulate" ? "animate-spin" : ""
              }`}
            />
            <span>
              {busyAction === "simulate"
                ? "Simulating Market..."
                : "Simulate Market Change"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleManualReprice}
            disabled={busyAction !== null || usingFallback}
            className="inline-flex items-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ivory transition-all hover:bg-obsidian disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                busyAction === "reprice" ? "animate-spin" : ""
              }`}
            />
            <span>
              {busyAction === "reprice" ? "Repricing..." : "Run Smart Repricing"}
            </span>
          </button>
        </div>
      </div>

      {/* Notices */}
      {usingDefaultPin && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-zinc-200 bg-alabaster/80 px-4 py-2.5 text-xs text-zinc-700">
          <ShieldCheck className="h-4 w-4 text-brass" />
          <span>
            Authenticated with demo default passcode. Set <code className="rounded bg-white px-1 py-0.5">ADMIN_PASSCODE</code> in Vercel environment variables for production security.
          </span>
        </div>
      )}

      {usingFallback && (
        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">
                PostgreSQL is not connected or initialized yet.
              </p>
              <p className="mt-0.5 text-amber-800">
                {dbError ??
                  "Add DATABASE_URL in Vercel Environment Variables, then click Sync Database."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleInitializeDatabase}
            disabled={busyAction !== null}
            className="shrink-0 rounded-full bg-amber-900 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-amber-50 hover:bg-amber-950 disabled:opacity-50"
          >
            {busyAction === "setup" ? "Connecting..." : "Initialize & Sync DB"}
          </button>
        </div>
      )}

      {bannerMessage && (
        <div
          className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            bannerMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {bannerMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{bannerMessage.text}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Auto-Priced SKUs</span>
            <Activity className="h-4 w-4 text-brass" />
          </div>
          <p className="mt-2 font-serif text-3xl font-medium text-charcoal">
            {kpis.autoCount} / {products.length}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">Active dynamic rules</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Avg Gross Margin</span>
            <DollarSign className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-serif text-3xl font-medium text-charcoal">
            {kpis.avgMargin.toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">Protected by min margin floor</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Market Competitive</span>
            <TrendingDown className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-serif text-3xl font-medium text-charcoal">
            {kpis.beatingMarketCount} SKUs
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">At or below lowest competitor</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Scarcity Protected</span>
            <Package className="h-4 w-4 text-amber-700" />
          </div>
          <p className="mt-2 font-serif text-3xl font-medium text-charcoal">
            {kpis.lowStockCount} SKUs
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">Stock &le; 3 units (margin hold)</p>
        </div>
      </div>

      {/* Price History Chart + Repricing Rules Summary */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-medium text-charcoal">
                Price Adjustment Trajectory
              </h2>
              <p className="text-xs text-zinc-500">
                Recent automated &amp; simulated price adjustments vs. lowest competitor
              </p>
            </div>
            <select
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              aria-label="Filter chart by product"
              className="rounded-full border border-zinc-300 bg-ivory px-3.5 py-1.5 text-xs text-charcoal focus:border-charcoal focus:outline-none"
            >
              <option value="all">All SKUs (Recent Events)</option>
              {products.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {chartLogs.length === 0 ? (
            <div className="mt-6 flex h-52 items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-ivory/60 text-xs text-zinc-500">
              Click &ldquo;Simulate Market Change&rdquo; to generate live price history curves.
            </div>
          ) : (
            <PriceHistorySvgChart logs={chartLogs} />
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-4">
          <h2 className="font-serif text-2xl font-medium text-charcoal">
            Engine Guardrails
          </h2>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-zinc-600">
            <li className="rounded-xl bg-alabaster/70 p-3">
              <span className="font-semibold text-charcoal">1. Margin Floor:</span>{" "}
              Never prices below <code className="rounded bg-white px-1">cost * (1 + minMargin%)</code>.
            </li>
            <li className="rounded-xl bg-alabaster/70 p-3">
              <span className="font-semibold text-charcoal">2. Smart Undercut:</span>{" "}
              Undercuts lowest competitor by $1 or 2% when safe above floor.
            </li>
            <li className="rounded-xl bg-alabaster/70 p-3">
              <span className="font-semibold text-charcoal">3. Scarcity Hold:</span>{" "}
              When stock &le; 3, raises toward <code className="rounded bg-white px-1">maxPriceCap</code>.
            </li>
            <li className="rounded-xl bg-alabaster/70 p-3">
              <span className="font-semibold text-charcoal">4. Profit Capture:</span>{" "}
              Raises +4% when competitors sit &gt;5% higher (staying &ge;3% below market).
            </li>
          </ul>
        </div>
      </div>

      {/* Product Pricing Matrix Table */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-6 py-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              Live Catalog &amp; Competitor Price Matrix
            </h2>
            <p className="text-xs text-zinc-500">
              Use <span className="font-medium text-charcoal">Edit</span> for quick price/stock/status changes, or <span className="font-medium text-charcoal">Details</span> to update photo &amp; description
            </p>
          </div>
          <button
            type="button"
            onClick={openAddProductModal}
            disabled={usingFallback}
            className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-brass disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Garment</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-alabaster/60 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              <tr>
                <th className="px-5 py-3.5">Garment</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Cost / Floor</th>
                <th className="px-4 py-3.5">Our Price</th>
                <th className="px-4 py-3.5">Margin</th>
                <th className="px-4 py-3.5">Lowest Competitor</th>
                <th className="px-4 py-3.5">Auto-Price</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {products.map((product) => {
                const isEditing = editingId === product.id;
                const isSaving = savingRowId === product.id;
                const floor = computeMinMarginFloor(
                  product.costPrice,
                  product.minMarginPercent
                );
                const lowestComp =
                  product.competitorPrices.length > 0
                    ? product.competitorPrices.reduce((min, cur) =>
                        cur.price < min.price ? cur : min
                      )
                    : null;
                const effectivePrice = isEditing
                  ? Number(draftPrice) || product.currentPrice
                  : product.currentPrice;
                const marginPct =
                  effectivePrice > 0
                    ? ((effectivePrice - product.costPrice) / effectivePrice) * 100
                    : 0;

                return (
                  <tr
                    key={product.id}
                    className={isEditing ? "bg-alabaster/50" : "hover:bg-ivory/60"}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div>
                          <Link
                            href={`/products/${product.slug}`}
                            className="inline-flex items-center gap-1 font-medium text-charcoal hover:text-brass"
                          >
                            <span>{product.name}</span>
                            <ExternalLink className="h-3 w-3 text-zinc-400" />
                          </Link>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                            <span>
                              {product.category} · Base ${product.basePrice.toFixed(0)} · Cap
                            </span>
                            {isEditing ? (
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={draftCap}
                                onChange={(e) => setDraftCap(e.target.value)}
                                aria-label={`Max price cap for ${product.name}`}
                                className="w-16 rounded border border-zinc-300 bg-white px-1.5 py-0.5 text-[11px] text-charcoal focus:border-charcoal focus:outline-none"
                              />
                            ) : (
                              <span>${product.maxPriceCap.toFixed(0)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={draftStock}
                            onChange={(e) => setDraftStock(e.target.value)}
                            aria-label={`Stock units for ${product.name}`}
                            className="w-16 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-charcoal focus:border-charcoal focus:outline-none"
                          />
                          <span className="text-[11px] text-zinc-500">units</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => !usingFallback && startEditingRow(product)}
                          title="Click to edit stock units"
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-80 ${
                            product.stock === 0
                              ? "bg-red-100 text-red-800"
                              : product.stock <= 3
                                ? "bg-amber-100 text-amber-800"
                                : "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {product.stock} units
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600">
                      ${product.costPrice.toFixed(0)} /{" "}
                      <span className="font-medium text-charcoal">
                        ${floor.toFixed(0)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <span className="text-zinc-500">$</span>
                          <input
                            type="number"
                            min={floor}
                            step="0.01"
                            value={draftPrice}
                            onChange={(e) => setDraftPrice(e.target.value)}
                            aria-label={`Current price for ${product.name}`}
                            className="w-24 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-semibold text-charcoal focus:border-charcoal focus:outline-none"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => !usingFallback && startEditingRow(product)}
                          title="Click to edit price"
                          className="text-sm font-semibold text-charcoal hover:text-brass"
                        >
                          ${product.currentPrice.toFixed(2)}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-emerald-800">
                        {marginPct.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {lowestComp ? (
                        <div>
                          <span className="font-medium text-charcoal">
                            ${lowestComp.price.toFixed(2)}
                          </span>
                          <p className="text-[11px] text-zinc-400">
                            {lowestComp.competitorName}
                          </p>
                        </div>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {isEditing ? (
                        <button
                          type="button"
                          onClick={() => setDraftAutoPricing((v) => !v)}
                          className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                            draftAutoPricing
                              ? "bg-emerald-900 text-emerald-50"
                              : "bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {draftAutoPricing ? "Active" : "Paused"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleAutoPricing(product)}
                          disabled={usingFallback}
                          className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                            product.autoPricingEnabled
                              ? "bg-emerald-900 text-emerald-50"
                              : "bg-zinc-200 text-zinc-600"
                          }`}
                        >
                          {product.autoPricingEnabled ? "Active" : "Paused"}
                        </button>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEditingRow(product)}
                            disabled={isSaving}
                            aria-label="Save row"
                            className="inline-flex items-center gap-1 rounded-full bg-charcoal px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ivory hover:bg-obsidian disabled:opacity-50"
                          >
                            <Check className="h-3 w-3" />
                            <span>{isSaving ? "Saving" : "Save"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditingRow}
                            disabled={isSaving}
                            aria-label="Cancel edit"
                            className="inline-flex items-center rounded-full border border-zinc-300 bg-white p-1 text-zinc-600 hover:text-charcoal"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditingRow(product)}
                            disabled={usingFallback}
                            title="Quick edit price, units & active status"
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-700 transition-colors hover:border-charcoal hover:text-charcoal disabled:opacity-40"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProductModal(product)}
                            disabled={usingFallback}
                            title="Edit photo, details & full pricing"
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-700 transition-colors hover:border-brass hover:text-brass disabled:opacity-40"
                          >
                            <ImageIcon className="h-3 w-3" />
                            <span>Details</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product)}
                            disabled={usingFallback}
                            aria-label={`Delete ${product.name}`}
                            title="Delete product"
                            className="inline-flex items-center rounded-full border border-zinc-200 bg-white p-1.5 text-zinc-400 transition-colors hover:border-red-300 hover:text-red-600 disabled:opacity-40"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Incoming Customer Orders */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-6 py-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              Received Customer Orders
            </h2>
            <p className="text-xs text-zinc-500">
              Orders placed via Express Checkout automatically decrement live inventory
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={refreshData}
              className="rounded-full border border-zinc-300 px-3 py-1 text-[11px] font-medium text-zinc-700 hover:border-charcoal hover:text-charcoal"
            >
              Refresh Orders
            </button>
            <span className="rounded-full bg-alabaster px-3 py-1 text-[11px] font-medium text-zinc-600">
              {orders.length} order{orders.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-zinc-500">
            No customer orders received yet. Place an order from the Wardrobe Bag to test live inventory decrement and order tracking.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-alabaster/60 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th className="px-5 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items Purchased</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-5 py-3">Fulfillment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-ivory/60">
                    <td className="whitespace-nowrap px-5 py-3 font-semibold text-charcoal">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-charcoal">{order.customerName}</p>
                      <p className="text-[11px] text-zinc-500">{order.customerEmail}</p>
                      <p className="max-w-xs truncate text-[11px] text-zinc-400">
                        {order.shippingAddress}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <ul className="space-y-0.5 text-[11px] text-zinc-700">
                        {order.items.map((item) => (
                          <li key={item.id}>
                            {item.name} ({item.size}) × {item.quantity}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-charcoal">
                      ${order.total.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-500">
                      {new Date(order.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleUpdateOrderStatus(
                            order.id,
                            e.target.value as OrderStatus
                          )
                        }
                        aria-label={`Order status for ${order.orderNumber}`}
                        className="rounded-full border border-zinc-300 bg-ivory px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-charcoal focus:border-charcoal focus:outline-none"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit Log Table */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              Repricing Audit Log
            </h2>
            <p className="text-xs text-zinc-500">
              Immutable ledger of automated, simulated, and cron price transitions
            </p>
          </div>
          <span className="rounded-full bg-alabaster px-3 py-1 text-[11px] font-medium text-zinc-600">
            {filteredLogs.length} entries
          </span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="px-6 py-12 text-center text-xs text-zinc-500">
            No price change events logged yet. Run &ldquo;Simulate Market Change&rdquo; above to see real-time audit logs.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-alabaster/60 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Trigger</th>
                  <th className="px-4 py-3">Price Change</th>
                  <th className="px-4 py-3">Lowest Comp</th>
                  <th className="px-5 py-3">Rule Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredLogs.map((log) => {
                  const delta = log.newPrice - log.oldPrice;
                  const isDown = delta < 0;
                  return (
                    <tr key={log.id} className="hover:bg-ivory/60">
                      <td className="whitespace-nowrap px-5 py-3 text-zinc-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-medium text-charcoal">
                        {log.productName ?? log.productId}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-alabaster px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-700">
                          {log.triggerType}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="text-zinc-400 line-through">
                          ${log.oldPrice.toFixed(2)}
                        </span>{" "}
                        <span className="mx-1 text-zinc-400">&rarr;</span>
                        <span className="font-semibold text-charcoal">
                          ${log.newPrice.toFixed(2)}
                        </span>{" "}
                        <span
                          className={`ml-1 inline-flex items-center gap-0.5 text-[11px] font-medium ${
                            isDown ? "text-emerald-700" : "text-amber-700"
                          }`}
                        >
                          {isDown ? (
                            <TrendingDown className="h-3 w-3" />
                          ) : (
                            <TrendingUp className="h-3 w-3" />
                          )}
                          {isDown ? "" : "+"}
                          {delta.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-600">
                        {log.competitorPrice !== null
                          ? `$${log.competitorPrice.toFixed(2)}`
                          : "—"}
                      </td>
                      <td className="px-5 py-3 text-zinc-600">{log.reason}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProductFormModal
        isOpen={modalOpen}
        editingProduct={modalProduct}
        passcode={passcode}
        onClose={() => setModalOpen(false)}
        onSaved={handleProductSaved}
      />
    </div>
  );
}

function PriceHistorySvgChart({ logs }: { logs: PriceLogDTO[] }) {
  const width = 640;
  const height = 210;
  const padX = 44;
  const padY = 24;

  const prices = logs.flatMap((l) =>
    l.competitorPrice !== null ? [l.oldPrice, l.newPrice, l.competitorPrice] : [l.oldPrice, l.newPrice]
  );
  const minVal = Math.min(...prices) * 0.94;
  const maxVal = Math.max(...prices) * 1.06;
  const range = Math.max(1, maxVal - minVal);

  const getX = (idx: number) =>
    logs.length <= 1
      ? width / 2
      : padX + (idx / (logs.length - 1)) * (width - padX * 2);

  const getY = (val: number) =>
    height - padY - ((val - minVal) / range) * (height - padY * 2);

  const newPricePoints = logs
    .map((l, idx) => `${getX(idx)},${getY(l.newPrice)}`)
    .join(" ");

  const compPoints = logs
    .map((l, idx) =>
      l.competitorPrice !== null ? `${getX(idx)},${getY(l.competitorPrice)}` : null
    )
    .filter(Boolean)
    .join(" ");

  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center gap-5 text-[11px] text-zinc-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-charcoal" />
          Atelier New Price
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brass" />
          Lowest Competitor
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-52 w-full overflow-visible rounded-xl bg-ivory/70"
      >
        {[0, 0.5, 1].map((t) => {
          const y = padY + t * (height - padY * 2);
          const labelVal = maxVal - t * range;
          return (
            <g key={t}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#E4E4E7"
                strokeDasharray="3 3"
              />
              <text
                x={8}
                y={y + 4}
                fontSize="10"
                fill="#71717A"
              >
                ${labelVal.toFixed(0)}
              </text>
            </g>
          );
        })}

        {compPoints && (
          <polyline
            fill="none"
            stroke="#9A7B4F"
            strokeWidth="2"
            strokeDasharray="4 4"
            points={compPoints}
          />
        )}

        <polyline
          fill="none"
          stroke="#18181B"
          strokeWidth="2.5"
          points={newPricePoints}
        />

        {logs.map((l, idx) => (
          <g key={l.id}>
            <circle
              cx={getX(idx)}
              cy={getY(l.newPrice)}
              r="4"
              fill="#18181B"
              stroke="#F8F6F2"
              strokeWidth="1.5"
            >
              <title>
                {l.productName}: ${l.oldPrice.toFixed(2)} → ${l.newPrice.toFixed(2)}
              </title>
            </circle>
          </g>
        ))}
      </svg>
    </div>
  );
}
