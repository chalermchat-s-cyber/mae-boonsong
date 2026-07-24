import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";
import type { StorefrontSettings } from "@/app/admin/_data";

/** GET /api/admin/settings/storefront — which optional landing sections are on. */
export async function GET() {
  return NextResponse.json(store().storefront);
}

/**
 * PATCH /api/admin/settings/storefront — toggle sections and/or edit the
 * Atelier story content. Accepts a partial body.
 */
export async function PATCH(req: Request) {
  const body = (await req.json()) as Partial<StorefrontSettings>;
  const storefront = store().storefront;
  if (typeof body.showFeedCalculator === "boolean") {
    storefront.showFeedCalculator = body.showFeedCalculator;
  }
  if (typeof body.showAtelier === "boolean") {
    storefront.showAtelier = body.showAtelier;
  }
  if (body.atelier) {
    storefront.atelier = { ...storefront.atelier, ...body.atelier };
  }
  return NextResponse.json(storefront);
}
