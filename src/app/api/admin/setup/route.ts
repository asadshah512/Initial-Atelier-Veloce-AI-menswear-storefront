import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { ensureDatabaseInitialized } from "@/lib/db-init";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await ensureDatabaseInitialized(true);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error ?? "Database setup failed" },
      { status: 500 }
    );
  }

  const productCount = await prisma.product.count();
  return NextResponse.json({ ok: true, productCount });
}
