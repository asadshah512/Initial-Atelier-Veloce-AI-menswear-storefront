"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import type { OrderDTO } from "@/lib/types";
import { ProductImage } from "./ProductImage";

type DrawerStep = "bag" | "checkout" | "confirmed";

export function CartDrawer() {
  const router = useRouter();
  const { items, isOpen, closeCart, updateQuantity, removeItem, clearCart, subtotal } =
    useCart();

  const [step, setStep] = useState<DrawerStep>("bag");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDTO | null>(null);

  if (!isOpen) return null;

  const freeShippingThreshold = 250;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const shippingCost = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 15;
  const estimatedTotal = subtotal + shippingCost;

  const handleClose = () => {
    setErrorMsg(null);
    if (step === "confirmed") {
      setStep("bag");
      setConfirmedOrder(null);
    }
    closeCart();
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          shippingAddress,
          items: items.map((item) => ({
            productId: item.productId,
            slug: item.slug,
            size: item.size,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Unable to place order.");
      }

      const placed = data.order as OrderDTO;
      try {
        window.localStorage.setItem(
          "atelier_veloce_last_order_v1",
          JSON.stringify({
            orderNumber: placed.orderNumber,
            email: placed.customerEmail,
          })
        );
      } catch {
        // Ignore storage errors
      }

      setConfirmedOrder(placed);
      setStep("confirmed");
      clearCart();
      setCustomerName("");
      setCustomerEmail("");
      setShippingAddress("");

      // Refresh server components and notify active storefront/PDP clients to re-fetch updated stock
      router.refresh();
      window.dispatchEvent(new CustomEvent("atelier-order-placed"));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to complete order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-obsidian/50 backdrop-blur-xs transition-opacity"
        onClick={handleClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-5">
          <div>
            <h2 className="font-serif text-2xl font-medium tracking-wide text-charcoal">
              {step === "checkout"
                ? "Express Checkout"
                : step === "confirmed"
                  ? "Order Confirmed"
                  : "Your Wardrobe Bag"}
            </h2>
            <p className="text-xs text-zinc-500">
              14-day complimentary returns &amp; tailored exchanges
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="rounded-full p-2 text-zinc-500 transition-colors hover:bg-alabaster hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {step !== "confirmed" && (
          <div className="border-b border-zinc-200/70 bg-alabaster/70 px-6 py-3">
            {remainingForFreeShipping > 0 ? (
              <p className="text-xs text-zinc-600">
                Add{" "}
                <span className="font-semibold text-charcoal">
                  ${remainingForFreeShipping.toFixed(0)}
                </span>{" "}
                more for complimentary Express Courier shipping.
              </p>
            ) : (
              <p className="text-xs font-medium text-emerald-800">
                Complimentary Express Courier shipping unlocked.
              </p>
            )}
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full bg-brass transition-all duration-300"
                style={{
                  width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === "confirmed" && confirmedOrder ? (
            <div className="flex flex-col justify-center py-4">
              <div className="flex flex-col items-center text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-700" />
                <h3 className="mt-4 font-serif text-2xl text-charcoal">
                  Thank You, {confirmedOrder.customerName}
                </h3>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-brass">
                  Order #{confirmedOrder.orderNumber}
                </p>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-zinc-600">
                  Your order has been received and inventory has been updated. Confirmation details recorded for{" "}
                  <span className="font-medium text-charcoal">
                    {confirmedOrder.customerEmail}
                  </span>
                  .
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 text-xs">
                <p className="font-semibold uppercase tracking-wider text-zinc-500">
                  Order Summary
                </p>
                <ul className="mt-3 space-y-2 border-b border-zinc-100 pb-3">
                  {confirmedOrder.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span className="text-zinc-700">
                        {item.name} ({item.size}) × {item.quantity}
                      </span>
                      <span className="font-medium text-charcoal">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 space-y-1 text-zinc-600">
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>
                      {confirmedOrder.shippingCost === 0
                        ? "Complimentary"
                        : `$${confirmedOrder.shippingCost.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-charcoal">
                    <span>Total Paid</span>
                    <span>${confirmedOrder.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <Link
                  href={`/track-order?orderNumber=${encodeURIComponent(
                    confirmedOrder.orderNumber
                  )}&email=${encodeURIComponent(confirmedOrder.customerEmail)}`}
                  onClick={handleClose}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-brass py-3 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-charcoal"
                >
                  <span>Track Order Status</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full rounded-full bg-charcoal py-3 text-xs font-medium uppercase tracking-[0.16em] text-ivory hover:bg-obsidian"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-zinc-300" />
              <p className="mt-4 font-serif text-xl text-charcoal">
                Your bag is currently empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-zinc-500">
                Explore our Italian blazers, Egyptian poplin shirts, and Goodyear-welted loafers.
              </p>
            </div>
          ) : step === "checkout" ? (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep("bag");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-charcoal"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Bag ({items.length})</span>
              </button>

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
                >
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Alexander Sterling"
                  className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-email"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
                >
                  Email Address
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-address"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
                >
                  Shipping Address
                </label>
                <textarea
                  id="checkout-address"
                  rows={3}
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="425 Madison Ave, Apt 12B, New York, NY 10017"
                  className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-3.5 text-xs">
                <p className="font-semibold uppercase tracking-wider text-zinc-500">
                  Items ({items.reduce((s, i) => s + i.quantity, 0)})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {items.map((item) => (
                    <li
                      key={`${item.productId}-${item.size}`}
                      className="flex justify-between text-zinc-700"
                    >
                      <span className="truncate pr-2">
                        {item.name} · {item.size} × {item.quantity}
                      </span>
                      <span className="font-medium text-charcoal">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </form>
          ) : (
            <ul className="space-y-5">
              {items.map((item) => (
                <li
                  key={`${item.productId}-${item.size}`}
                  className="flex gap-4 border-b border-zinc-200/80 pb-5"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={handleClose}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-md bg-alabaster"
                  >
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={handleClose}
                          className="text-sm font-medium text-charcoal hover:text-brass"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.size)}
                          aria-label="Remove item"
                          className="text-zinc-400 transition-colors hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {item.color} · Size {item.size}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-zinc-300 bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.size, item.quantity - 1)
                          }
                          className="px-2.5 py-1 text-zinc-600 hover:text-charcoal"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2 text-xs font-medium text-charcoal">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.size, item.quantity + 1)
                          }
                          className="px-2.5 py-1 text-zinc-600 hover:text-charcoal"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-charcoal">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && step !== "confirmed" && (
          <div className="border-t border-zinc-200 bg-white px-6 py-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Express Shipping</span>
                <span>
                  {shippingCost === 0 ? "Complimentary" : `$${shippingCost.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-100 pt-2 text-base font-semibold text-charcoal">
                <span>Estimated Total</span>
                <span>${estimatedTotal.toFixed(2)}</span>
              </div>
            </div>

            {step === "bag" ? (
              <button
                type="button"
                onClick={() => setStep("checkout")}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-charcoal py-3 text-xs font-medium uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-obsidian"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-charcoal py-3 text-xs font-medium uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-obsidian disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Placing Order...</span>
                  </>
                ) : (
                  <>
                    <span>Place Order — ${estimatedTotal.toFixed(2)}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
