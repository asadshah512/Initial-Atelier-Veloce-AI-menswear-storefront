"use client";

import { useState, useEffect } from "react";
import { X, Upload, Link2, Plus, Trash2, Loader2, AlertCircle } from "lucide-react";
import type { ProductDTO } from "@/lib/types";
import { computeMinMarginFloor } from "@/lib/pricing";
import { ProductImage } from "./ProductImage";

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduct: ProductDTO | null;
  passcode: string;
  onClose: () => void;
  onSaved: (product: ProductDTO, mode: "create" | "edit") => void;
}

const CATEGORIES = ["Jackets", "Shirts", "Trousers", "Ties", "Belts", "Loafers"];
const STYLE_TAGS = ["formal", "smart-casual", "business-casual", "evening"];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas compression unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProductFormModal({
  isOpen,
  editingProduct,
  passcode,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const isEdit = Boolean(editingProduct);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Jackets");
  const [subCategory, setSubCategory] = useState("");
  const [styleTag, setStyleTag] = useState("smart-casual");
  const [color, setColor] = useState("");
  const [fabric, setFabric] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const [costPrice, setCostPrice] = useState("100");
  const [basePrice, setBasePrice] = useState("240");
  const [currentPrice, setCurrentPrice] = useState("240");
  const [maxPriceCap, setMaxPriceCap] = useState("300");
  const [minMarginPercent, setMinMarginPercent] = useState("20");
  const [stock, setStock] = useState("12");
  const [autoPricingEnabled, setAutoPricingEnabled] = useState(true);

  const [competitors, setCompetitors] = useState<
    { competitorName: string; price: string }[]
  >([
    { competitorName: "Savile & Co.", price: "" },
    { competitorName: "Mr. Porter", price: "" },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setSubCategory(editingProduct.subCategory);
      setStyleTag(editingProduct.styleTag);
      setColor(editingProduct.color);
      setFabric(editingProduct.fabric);
      setDescription(editingProduct.description);
      setImageUrl(editingProduct.imageUrl);
      setCostPrice(String(editingProduct.costPrice));
      setBasePrice(String(editingProduct.basePrice));
      setCurrentPrice(String(editingProduct.currentPrice));
      setMaxPriceCap(String(editingProduct.maxPriceCap));
      setMinMarginPercent(String(editingProduct.minMarginPercent));
      setStock(String(editingProduct.stock));
      setAutoPricingEnabled(editingProduct.autoPricingEnabled);
    } else {
      setName("");
      setCategory("Jackets");
      setSubCategory("");
      setStyleTag("smart-casual");
      setColor("");
      setFabric("");
      setDescription("");
      setImageUrl("");
      setCostPrice("120");
      setBasePrice("290");
      setCurrentPrice("290");
      setMaxPriceCap("360");
      setMinMarginPercent("20");
      setStock("15");
      setAutoPricingEnabled(true);
      setCompetitors([
        { competitorName: "Savile & Co.", price: "" },
        { competitorName: "Mr. Porter", price: "" },
      ]);
    }
  }, [isOpen, editingProduct]);

  if (!isOpen) return null;

  const numCost = Number(costPrice) || 0;
  const numCurrent = Number(currentPrice) || 0;
  const numMarginPct = Number(minMarginPercent) || 0;
  const marginFloor = computeMinMarginFloor(numCost, numMarginPct);
  const grossMarginPct =
    numCurrent > 0 ? ((numCurrent - numCost) / numCurrent) * 100 : 0;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setErrorMsg(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to process image file."
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const endpoint = "/api/products";
      const method = isEdit ? "PATCH" : "POST";
      const payload = isEdit
        ? {
            productId: editingProduct!.id,
            name,
            category,
            subCategory,
            styleTag,
            color,
            fabric,
            description,
            imageUrl,
            costPrice: Number(costPrice),
            basePrice: Number(basePrice),
            currentPrice: Number(currentPrice),
            maxPriceCap: Number(maxPriceCap),
            minMarginPercent: Number(minMarginPercent),
            stock: Math.floor(Number(stock)),
            autoPricingEnabled,
          }
        : {
            name,
            category,
            subCategory,
            styleTag,
            color,
            fabric,
            description,
            imageUrl,
            costPrice: Number(costPrice),
            basePrice: Number(basePrice),
            currentPrice: Number(currentPrice),
            maxPriceCap: Number(maxPriceCap),
            minMarginPercent: Number(minMarginPercent),
            stock: Math.floor(Number(stock)),
            autoPricingEnabled,
            competitors: competitors
              .filter((c) => c.competitorName.trim() && Number(c.price) > 0)
              .map((c) => ({
                competitorName: c.competitorName.trim(),
                price: Number(c.price),
              })),
          };

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save product.");
      }

      onSaved(data.product as ProductDTO, isEdit ? "edit" : "create");
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to save product."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-obsidian/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-ivory shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brass">
              {isEdit ? "Update Catalog Garment" : "Add Custom Garment"}
            </p>
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              {isEdit ? `Edit ${editingProduct?.name}` : "New Product Listing"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-2 text-zinc-500 hover:bg-alabaster hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="product-modal-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-6 overflow-y-auto px-6 py-5"
        >
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Image Upload + URL Preview */}
          <div className="grid grid-cols-1 gap-5 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <div className="aspect-[3/4] overflow-hidden rounded-lg border border-zinc-200 bg-alabaster">
                {imageUrl ? (
                  <ProductImage
                    src={imageUrl}
                    alt={name || "Product preview"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-4 text-center text-xs text-zinc-400">
                    <Upload className="h-6 w-6 text-zinc-300" />
                    <span className="mt-2">Upload photo or paste URL</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 sm:col-span-8">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                  Product Image (Upload or URL)
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-obsidian">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingImage ? "Processing..." : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[11px] text-zinc-400">
                    Auto-optimized for fast serverless loading
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="prod-image-url"
                  className="flex items-center gap-1 text-[11px] font-medium text-zinc-500"
                >
                  <Link2 className="h-3 w-3" />
                  <span>Or paste an Image URL (Unsplash / CDN)</span>
                </label>
                <input
                  id="prod-image-url"
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-ivory px-3 py-2 text-xs text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Product Details */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="prod-name"
                className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
              >
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Venetian Midnight Double-Breasted Blazer"
                className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prod-category"
                className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
              >
                Category *
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prod-subcategory"
                className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
              >
                Sub-Category
              </label>
              <input
                id="prod-subcategory"
                type="text"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                placeholder="e.g. Tailored Blazers, Dress Shirts"
                className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prod-color"
                className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
              >
                Color *
              </label>
              <input
                id="prod-color"
                type="text"
                required
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g. Navy, Charcoal, White, Sand"
                className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prod-style"
                className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
              >
                Style Tag *
              </label>
              <select
                id="prod-style"
                value={styleTag}
                onChange={(e) => setStyleTag(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
              >
                {STYLE_TAGS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prod-fabric"
                className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
              >
                Fabric / Composition
              </label>
              <input
                id="prod-fabric"
                type="text"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                placeholder="e.g. 100% Super 120s Italian Virgin Wool"
                className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prod-desc"
                className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-600"
              >
                Editorial Description *
              </label>
              <textarea
                id="prod-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe cut, tailoring details, and styling versatility..."
                className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-charcoal focus:outline-none"
              />
            </div>
          </div>

          {/* Pricing & Inventory */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal">
                Pricing Guardrails &amp; Inventory
              </h3>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="text-zinc-500">
                  Min Floor:{" "}
                  <strong className="text-charcoal">${marginFloor.toFixed(2)}</strong>
                </span>
                <span className="text-zinc-500">
                  Gross Margin:{" "}
                  <strong className="text-emerald-800">
                    {grossMarginPct.toFixed(1)}%
                  </strong>
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Cost Price ($) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-ivory px-3 py-2 text-xs font-medium text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Base Price ($) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-ivory px-3 py-2 text-xs font-medium text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Selling Price ($) *
                </label>
                <input
                  type="number"
                  min={marginFloor}
                  step="0.01"
                  required
                  value={currentPrice}
                  onChange={(e) => setCurrentPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-ivory px-3 py-2 text-xs font-semibold text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Max Price Cap ($) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={maxPriceCap}
                  onChange={(e) => setMaxPriceCap(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-ivory px-3 py-2 text-xs font-medium text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Min Margin (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  step="1"
                  required
                  value={minMarginPercent}
                  onChange={(e) => setMinMarginPercent(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-ivory px-3 py-2 text-xs font-medium text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Stock Units *
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-ivory px-3 py-2 text-xs font-medium text-charcoal focus:border-charcoal focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
              <span className="text-xs text-zinc-600">
                Enable Dynamic Auto-Pricing for this SKU
              </span>
              <button
                type="button"
                onClick={() => setAutoPricingEnabled((v) => !v)}
                className={`rounded-full px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                  autoPricingEnabled
                    ? "bg-emerald-900 text-emerald-50"
                    : "bg-zinc-200 text-zinc-600"
                }`}
              >
                {autoPricingEnabled ? "Active" : "Paused"}
              </button>
            </div>
          </div>

          {/* Optional Competitor Benchmarks on Create */}
          {!isEdit && (
            <div className="rounded-xl border border-zinc-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal">
                    Competitor Price Feeds (Optional)
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Used by the Smart Repricing Engine &amp; Market Simulator
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCompetitors((prev) => [
                      ...prev,
                      { competitorName: "", price: "" },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-300 px-3 py-1 text-[11px] font-medium text-charcoal hover:border-charcoal"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Competitor</span>
                </button>
              </div>

              <div className="mt-3 space-y-2">
                {competitors.map((comp, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={comp.competitorName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCompetitors((prev) =>
                          prev.map((c, i) =>
                            i === idx ? { ...c, competitorName: val } : c
                          )
                        );
                      }}
                      placeholder="Competitor (e.g. SuitSupply)"
                      className="flex-1 rounded-lg border border-zinc-300 bg-ivory px-3 py-1.5 text-xs text-charcoal focus:border-charcoal focus:outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={comp.price}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCompetitors((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, price: val } : c))
                        );
                      }}
                      placeholder="Price ($)"
                      className="w-28 rounded-lg border border-zinc-300 bg-ivory px-3 py-1.5 text-xs text-charcoal focus:border-charcoal focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCompetitors((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove competitor"
                      className="p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-zinc-200 bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-zinc-300 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-700 hover:border-charcoal hover:text-charcoal"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="product-modal-form"
            disabled={submitting || uploadingImage}
            className="inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-obsidian disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>
              {submitting
                ? "Saving..."
                : isEdit
                  ? "Save Changes"
                  : "Publish Product"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
