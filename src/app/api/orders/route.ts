import { NextRequest, NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { ensureDatabaseInitialized } from "@/lib/db-init";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { getRecentOrders } from "@/lib/store-data";
import { runRepriceEngine } from "@/lib/reprice-runner";
import { roundCents } from "@/lib/pricing";

export const dynamic = "force-dynamic";

interface IncomingOrderItem {
  productId?: string;
  slug: string;
  size: string;
  quantity: number;
}

const VALID_STATUSES = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export async function GET(request: NextRequest) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await getRecentOrders(60);
  return NextResponse.json({ orders });
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Connect PostgreSQL to place live orders." },
      { status: 503 }
    );
  }

  const init = await ensureDatabaseInitialized();
  if (!init.ok) {
    return NextResponse.json(
      { error: init.error ?? "Database initialization failed." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const customerName = String(body?.customerName ?? "").trim();
    const customerEmail = String(body?.customerEmail ?? "").trim();
    const shippingAddress = String(body?.shippingAddress ?? "").trim();
    const rawItems = (body?.items ?? []) as IncomingOrderItem[];

    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }
    if (!customerEmail || !customerEmail.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!shippingAddress || shippingAddress.length < 5) {
      return NextResponse.json(
        { error: "Please enter a complete shipping address." },
        { status: 400 }
      );
    }
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return NextResponse.json(
        { error: "Your bag is empty." },
        { status: 400 }
      );
    }

    // Aggregate quantities per product slug in case multiple sizes of same SKU are ordered
    const requestedBySlug = new Map<string, number>();
    for (const item of rawItems) {
      const qty = Math.floor(Number(item.quantity));
      if (!item.slug || !Number.isFinite(qty) || qty < 1) {
        return NextResponse.json(
          { error: "Invalid cart item quantity." },
          { status: 400 }
        );
      }
      requestedBySlug.set(item.slug, (requestedBySlug.get(item.slug) ?? 0) + qty);
    }

    const result = await prisma.$transaction(async (tx) => {
      const slugs = Array.from(requestedBySlug.keys());
      const products = await tx.product.findMany({
        where: { slug: { in: slugs } },
      });
      const productBySlug = new Map(products.map((p) => [p.slug, p]));

      // Verify stock availability for every SKU
      for (const [slug, neededQty] of requestedBySlug.entries()) {
        const prod = productBySlug.get(slug);
        if (!prod) {
          throw new Error(`PRODUCT_NOT_FOUND:${slug}`);
        }
        if (prod.stock < neededQty) {
          throw new Error(
            `INSUFFICIENT_STOCK:${prod.name} only has ${prod.stock} unit(s) remaining.`
          );
        }
      }

      // Build verified order items and decrement stock atomically
      const orderItemsData: {
        productId: string;
        name: string;
        slug: string;
        size: string;
        color: string;
        price: number;
        quantity: number;
      }[] = [];

      let subtotal = 0;

      for (const item of rawItems) {
        const prod = productBySlug.get(item.slug)!;
        const qty = Math.floor(Number(item.quantity));
        const unitPrice = roundCents(prod.currentPrice);
        subtotal = roundCents(subtotal + unitPrice * qty);

        orderItemsData.push({
          productId: prod.id,
          name: prod.name,
          slug: prod.slug,
          size: String(item.size || "M"),
          color: prod.color,
          price: unitPrice,
          quantity: qty,
        });
      }

      const lowStockTriggerIds: string[] = [];
      for (const [slug, totalQty] of requestedBySlug.entries()) {
        const prod = productBySlug.get(slug)!;
        const updatedProd = await tx.product.update({
          where: { id: prod.id },
          data: { stock: { decrement: totalQty } },
        });
        if (updatedProd.stock <= 3 && updatedProd.autoPricingEnabled) {
          lowStockTriggerIds.push(updatedProd.id);
        }
      }

      const shippingCost = subtotal >= 250 ? 0 : 15;
      const total = roundCents(subtotal + shippingCost);
      const orderNumber = `AV-${Date.now().toString().slice(-6)}-${Math.floor(
        100 + Math.random() * 900
      )}`;

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          customerName,
          customerEmail,
          shippingAddress,
          subtotal,
          shippingCost,
          total,
          status: "CONFIRMED",
          items: {
            create: orderItemsData,
          },
        },
        include: { items: true },
      });

      return { createdOrder, lowStockTriggerIds };
    });

    // Trigger dynamic pricing protection if any purchased item entered low stock (<= 3)
    for (const prodId of result.lowStockTriggerIds) {
      try {
        await runRepriceEngine("MANUAL", prodId);
      } catch {
        // Non-blocking repricing hook
      }
    }

    return NextResponse.json(
      {
        order: {
          ...result.createdOrder,
          createdAt: result.createdOrder.createdAt.toISOString(),
          updatedAt: result.createdOrder.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Order failed";
    if (msg.startsWith("INSUFFICIENT_STOCK:")) {
      return NextResponse.json(
        { error: msg.replace("INSUFFICIENT_STOCK:", "") },
        { status: 409 }
      );
    }
    if (msg.startsWith("PRODUCT_NOT_FOUND:")) {
      return NextResponse.json(
        { error: `Item not found in catalog (${msg.replace("PRODUCT_NOT_FOUND:", "")}).` },
        { status: 404 }
      );
    }
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Unable to place order right now. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const orderId = String(body?.orderId ?? "");
    const status = String(body?.status ?? "").toUpperCase();

    if (!orderId || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Valid orderId and status are required" },
        { status: 400 }
      );
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status },
      include: { items: true },
    });

    return NextResponse.json({
      order: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("PATCH /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to update order status" },
      { status: 500 }
    );
  }
}
