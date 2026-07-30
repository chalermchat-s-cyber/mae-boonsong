import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import {
  getStorefrontSettings,
  parseStorefrontSettings,
  STOREFRONT_SETTINGS_KEY,
} from "@/lib/storefront-settings";

function apiError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error("storefront settings failed", error);
  return NextResponse.json(
    { error: "Unable to process storefront settings." },
    { status: 500 },
  );
}

/** Returns the persisted Feed Calculator and Atelier configuration. */
export async function GET() {
  try {
    await requirePermission("settings.read");
    return NextResponse.json(await getStorefrontSettings());
  } catch (error) {
    return apiError(error);
  }
}

/**
 * Persists Feed Calculator visibility, Atelier visibility, and Atelier copy.
 */
export async function PATCH(req: Request) {
  try {
    await requirePermission("settings.manage");
    const settings = parseStorefrontSettings(await req.json());
    await prisma.storeSetting.upsert({
      where: { key: STOREFRONT_SETTINGS_KEY },
      create: { key: STOREFRONT_SETTINGS_KEY, value: settings },
      update: { value: settings },
    });
    return NextResponse.json(settings);
  } catch (error) {
    return apiError(error);
  }
}
