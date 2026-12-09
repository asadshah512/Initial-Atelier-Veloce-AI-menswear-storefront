import { NextRequest, NextResponse } from "next/server";
import { runRepriceEngine, simulateMarketFluctuations } from "@/lib/reprice-runner";

export const dynamic = "force-dynamic";

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    // Allow local testing when CRON_SECRET is not set, block in production if needed
    return process.env.NODE_ENV !== "production";
  }
  const authHeader = request.headers.get("authorization");
  const headerSecret = request.headers.get("x-cron-secret");
  return authHeader === `Bearer ${secret}` || headerSecret === secret;
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const shouldSimulate = searchParams.get("simulate") === "true";

    if (shouldSimulate) {
      const sim = await simulateMarketFluctuations();
      return NextResponse.json({
        ok: true,
        mode: "simulate+reprice",
        ...sim,
      });
    }

    const summary = await runRepriceEngine("CRON");
    return NextResponse.json({
      ok: true,
      mode: "reprice",
      ...summary,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Cron repricing failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
