import { NextRequest, NextResponse } from "next/server";
import { getExpectedAdminPasscode } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const submitted = String(body?.passcode ?? "").trim();
    const { passcode, isDefault } = getExpectedAdminPasscode();

    if (submitted && submitted === passcode) {
      return NextResponse.json({
        authenticated: true,
        usingDefaultPasscode: isDefault,
      });
    }

    return NextResponse.json(
      { authenticated: false, error: "Incorrect admin passcode." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { authenticated: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
