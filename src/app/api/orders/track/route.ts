import { NextRequest, NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { ensureDatabaseInitialized } from "@/lib/db-init";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Order tracking requires a connected PostgreSQL database." },
      { status: 503 }
    );
  }

  const init = await ensureDatabaseInitialized();
  if (!init.ok) {
    return NextResponse.json(
      { error: init.error ?? "Database unavailable." },
      { status: 503 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = (searchParams.get("orderNumber") ?? "").trim().toUpperCase();
    const email = (searchParams.get("email") ?? "").trim().toLowerCase();

    if (!orderNumber || !email) {
      return NextResponse.json(
        { error: "Both orderNumber and email are required to track an order." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber: { equals: orderNumber, mode: "insensitive" },
        customerEmail: { equals: email, mode: "insensitive" },
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        {
          error:
            "No order matched that order number and email address. Please verify your confirmation details.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      order: {
        ...order,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("GET /api/orders/track error:", error);
    return NextResponse.json(
      { error: "Unable to look up order status right now." },
      { status: 500 }
    );
  }
}
