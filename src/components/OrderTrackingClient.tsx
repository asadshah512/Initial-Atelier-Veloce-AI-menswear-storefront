"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  PackageCheck,
  Scissors,
  Truck,
  CheckCircle2,
  Search,
  RefreshCw,
  ArrowLeft,
  AlertCircle,
  MapPin,
  Clock,
  ExternalLink,
} from "lucide-react";
import type { OrderDTO } from "@/lib/types";

const LAST_ORDER_KEY = "atelier_veloce_last_order_v1";

const TIMELINE_STEPS = [
  {
    key: "CONFIRMED",
    label: "Order Confirmed",
    description: "Payment & inventory reserved in our atelier.",
    icon: PackageCheck,
  },
  {
    key: "PROCESSING",
    label: "Tailoring & Inspection",
    description: "Garments steamed, quality-checked, and wrapped.",
    icon: Scissors,
  },
  {
    key: "SHIPPED",
    label: "Express Courier Dispatched",
    description: "In transit via priority insured courier.",
    icon: Truck,
  },
  {
    key: "DELIVERED",
    label: "Delivered",
    description: "Arrived at your destination. 14-day returns active.",
    icon: CheckCircle2,
  },
] as const;

export function OrderTrackingClient() {
  const searchParams = useSearchParams();
  const initialOrderNum = searchParams.get("orderNumber") ?? "";
  const initialEmail = searchParams.get("email") ?? "";

  const [orderNumber, setOrderNumber] = useState(initialOrderNum);
  const [email, setEmail] = useState(initialEmail);
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOrder, setSavedOrder] = useState<{
    orderNumber: string;
    email: string;
  } | null>(null);

  const lookupOrder = useCallback(async (num: string, mail: string) => {
    const cleanNum = num.trim();
    const cleanMail = mail.trim();
    if (!cleanNum || !cleanMail) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(
          cleanNum
        )}&email=${encodeURIComponent(cleanMail)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        throw new Error(data.error ?? "Order not found.");
      }
      setOrder(data.order as OrderDTO);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to look up order status."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LAST_ORDER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { orderNumber?: string; email?: string };
        if (parsed.orderNumber && parsed.email) {
          setSavedOrder({ orderNumber: parsed.orderNumber, email: parsed.email });
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (initialOrderNum && initialEmail) {
      setOrderNumber(initialOrderNum);
      setEmail(initialEmail);
      lookupOrder(initialOrderNum, initialEmail);
    }
  }, [initialOrderNum, initialEmail, lookupOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupOrder(orderNumber, email);
  };

  const activeStepIndex = order
    ? Math.max(
        0,
        TIMELINE_STEPS.findIndex((s) => s.key === order.status)
      )
    : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-zinc-500 transition-colors hover:text-charcoal"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Collection</span>
      </Link>

      <div className="mt-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brass">
          Client Services
        </p>
        <h1 className="mt-1 font-serif text-4xl font-medium text-charcoal">
          Track Your Order
        </h1>
        <p className="mt-2 max-w-xl text-sm text-zinc-600">
          Enter your Atelier Veloce order number and confirmation email to view real-time fulfillment progress.
        </p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label
              htmlFor="track-order-number"
              className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
            >
              Order Number
            </label>
            <input
              id="track-order-number"
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="AV-123456-789"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-ivory px-3.5 py-2.5 text-sm text-charcoal placeholder:text-zinc-400 focus:border-charcoal focus:outline-none"
            />
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="track-email"
              className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
            >
              Confirmation Email
            </label>
            <input
              id="track-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-ivory px-3.5 py-2.5 text-sm text-charcoal placeholder:text-zinc-400 focus:border-charcoal focus:outline-none"
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-charcoal py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ivory transition-colors hover:bg-obsidian disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{loading ? "..." : "Track"}</span>
            </button>
          </div>
        </div>

        {savedOrder && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
            <span>Recent order on this device:</span>
            <button
              type="button"
              onClick={() => {
                setOrderNumber(savedOrder.orderNumber);
                setEmail(savedOrder.email);
                lookupOrder(savedOrder.orderNumber, savedOrder.email);
              }}
              className="rounded-full border border-zinc-300 bg-alabaster/70 px-3 py-1 font-medium text-charcoal transition-colors hover:border-brass hover:text-brass"
            >
              Load #{savedOrder.orderNumber}
            </button>
          </div>
        )}
      </form>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Live Order Status & Timeline */}
      {order && (
        <div className="mt-8 space-y-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-5">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-serif text-2xl font-medium text-charcoal">
                    Order #{order.orderNumber}
                  </h2>
                  <span className="rounded-full bg-emerald-900 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-50">
                    {order.status}
                  </span>
                </div>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    Placed {new Date(order.createdAt).toLocaleString()} · Last updated{" "}
                    {new Date(order.updatedAt).toLocaleString()}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => lookupOrder(order.orderNumber, order.customerEmail)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-charcoal disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh Status</span>
              </button>
            </div>

            {/* 4-Step Progress Timeline */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
              {TIMELINE_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const reached = idx <= activeStepIndex;
                const isCurrent = idx === activeStepIndex;

                return (
                  <div
                    key={step.key}
                    className={`rounded-xl border p-4 transition-all ${
                      isCurrent
                        ? "border-brass bg-alabaster/70 shadow-2xs"
                        : reached
                          ? "border-emerald-200 bg-emerald-50/40"
                          : "border-zinc-200 bg-ivory/40 opacity-55"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full ${
                          reached
                            ? isCurrent
                              ? "bg-brass text-white"
                              : "bg-emerald-800 text-white"
                            : "bg-zinc-200 text-zinc-500"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        Step 0{idx + 1}
                      </span>
                    </div>
                    <h3 className="mt-3 text-xs font-semibold text-charcoal">
                      {step.label}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delivery & Line Items */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 md:col-span-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">
                Delivery Destination
              </h3>
              <div className="mt-4 flex items-start gap-2.5 text-xs text-zinc-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                <div>
                  <p className="font-semibold text-charcoal">{order.customerName}</p>
                  <p className="mt-0.5 text-zinc-500">{order.customerEmail}</p>
                  <p className="mt-2 whitespace-pre-line leading-relaxed text-zinc-700">
                    {order.shippingAddress}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 md:col-span-7">
              <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500">
                Garments in This Order
              </h3>
              <ul className="mt-4 divide-y divide-zinc-100">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between py-3 text-xs"
                  >
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="inline-flex items-center gap-1 font-medium text-charcoal hover:text-brass"
                      >
                        <span>{item.name}</span>
                        <ExternalLink className="h-3 w-3 text-zinc-400" />
                      </Link>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        {item.color} · Size {item.size} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-charcoal">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-1.5 border-t border-zinc-200 pt-3 text-xs">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span>${order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Express Courier</span>
                  <span>
                    {order.shippingCost === 0
                      ? "Complimentary"
                      : `$${order.shippingCost.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between pt-1 text-sm font-semibold text-charcoal">
                  <span>Total Paid</span>
                  <span>${order.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
