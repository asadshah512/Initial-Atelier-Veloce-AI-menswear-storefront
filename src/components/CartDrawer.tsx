"use client";

import { useState } from "react";
import Link from "next/link";
import { X, Minus, Plus, Trash2, ShoppingBag, CheckCircle2, ArrowRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { ProductImage } from "./ProductImage";

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, clearCart, subtotal } =
    useCart();
  const [checkedOut, setCheckedOut] = useState(false);

  if (!isOpen) return null;

  const freeShippingThreshold = 250;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const shippingCost = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 15;

  const handleCheckout = () => {
    setCheckedOut(true);
    setTimeout(() => {
      clearCart();
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-obsidian/50 backdrop-blur-xs transition-opacity"
        onClick={() => {
          setCheckedOut(false);
          closeCart();
        }}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-5">
          <div>
            <h2 className="font-serif text-2xl font-medium tracking-wide text-charcoal">
              Your Wardrobe Bag
            </h2>
            <p className="text-xs text-zinc-500">
              14-day complimentary returns &amp; tailored exchanges
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCheckedOut(false);
              closeCart();
            }}
            aria-label="Close bag"
            className="rounded-full p-2 text-zinc-500 transition-colors hover:bg-alabaster hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping progress */}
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

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {checkedOut ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-700" />
              <h3 className="mt-4 font-serif text-2xl text-charcoal">
                Reservation Confirmed
              </h3>
              <p className="mt-2 max-w-xs text-sm text-zinc-600">
                Your tailored pieces have been reserved in this portfolio demo. No payment was processed.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCheckedOut(false);
                  closeCart();
                }}
                className="mt-6 rounded-full bg-charcoal px-6 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-ivory hover:bg-obsidian"
              >
                Continue Browsing
              </button>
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
          ) : (
            <ul className="space-y-5">
              {items.map((item) => (
                <li
                  key={`${item.productId}-${item.size}`}
                  className="flex gap-4 border-b border-zinc-200/80 pb-5"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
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
                          onClick={closeCart}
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

        {items.length > 0 && !checkedOut && (
          <div className="border-t border-zinc-200 bg-white px-6 py-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Express Shipping</span>
                <span>{shippingCost === 0 ? "Complimentary" : `$${shippingCost.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-100 pt-2 text-base font-semibold text-charcoal">
                <span>Estimated Total</span>
                <span>${(subtotal + shippingCost).toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-charcoal py-3 text-xs font-medium uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-obsidian"
            >
              <span>Complete Order</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
