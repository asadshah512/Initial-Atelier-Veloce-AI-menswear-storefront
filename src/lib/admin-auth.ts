import { NextRequest } from "next/server";

export function getExpectedAdminPasscode(): {
  passcode: string;
  isDefault: boolean;
} {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (configured) {
    return { passcode: configured, isDefault: false };
  }
  return { passcode: "1234", isDefault: true };
}

export function verifyAdminRequest(request: NextRequest): boolean {
  const provided = request.headers.get("x-admin-passcode")?.trim();
  if (!provided) return false;
  const { passcode } = getExpectedAdminPasscode();
  return provided === passcode;
}
