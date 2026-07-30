import { NextResponse } from "next/server";

import { getStorefrontSettings } from "@/lib/storefront-settings";

/** Exposes the public Feed Calculator and Atelier configuration. */
export async function GET() {
  try {
    return NextResponse.json(await getStorefrontSettings());
  } catch (error) {
    console.error("public storefront settings failed", error);
    return NextResponse.json(
      { error: "Unable to load storefront settings." },
      { status: 500 },
    );
  }
}
