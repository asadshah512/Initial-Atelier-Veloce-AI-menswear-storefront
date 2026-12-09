import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { simulateMarketFluctuations } from "@/lib/reprice-runner";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!verifyAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await simulateMarketFluctuations();
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to simulate market changes";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
