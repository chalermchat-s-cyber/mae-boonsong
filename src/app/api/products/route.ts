import { NextResponse } from "next/server";

import { getStorefrontCatalog } from "@/lib/storefront-catalog";

/**
 * Returns the active public product catalogue and category filters.
 * The response is briefly cached at the edge while allowing stale revalidation.
 */
export async function GET() {
  try {
    const catalog = await getStorefrontCatalog();
    return NextResponse.json(catalog, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("public product catalogue failed", error);
    return NextResponse.json(
      { error: "โหลดสินค้าไม่สำเร็จ" },
      { status: 500 },
    );
  }
}
