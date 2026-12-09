import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { runRepriceEngine } from "@/lib/reprice-runner";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    let productId: string | undefined;
    try {
      const body = await request.json();
      productId = body?.productId;
    } catch {
      // Optional body
    }

    const summary = await runRepriceEngine("MANUAL", productId);
    return NextResponse.json(summary);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to run repricing engine";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
