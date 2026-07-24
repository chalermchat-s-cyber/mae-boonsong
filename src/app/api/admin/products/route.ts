import { NextResponse } from "next/server";

import { newId, store } from "@/lib/admin-store";
import {
  parseIngredients,
  parseVariants,
  slugify,
} from "@/lib/product-parse";
import type { Product } from "@/app/products-data";

/** GET /api/admin/products — list the catalogue. */
export async function GET() {
  return NextResponse.json(store().products);
}

/**
 * POST /api/admin/products — create a product. `variants` เป็นหัวใจของราคา:
 * [{ name, detail?, price, stock? }] — จะเป็นถุง/ไซซ์/แพ็ค/รส อะไรก็ได้
 * (stock ที่ส่งมาคือยอดตั้งต้น — ความเคลื่อนไหวถัดไปผ่าน stock ledger เท่านั้น)
 */
export async function POST(req: Request) {
  const body = await req.json();
  const id = newId("p");
  const variants = parseVariants(body.variants);
  if (variants.length === 0) {
    return NextResponse.json(
      { error: "ต้องมีอย่างน้อย 1 ตัวเลือก (variant)" },
      { status: 400 },
    );
  }
  const product: Product = {
    id,
    slug: slugify(String(body.nameEn ?? ""), id),
    name: String(body.name ?? "").trim() || "สินค้าใหม่",
    nameEn: String(body.nameEn ?? "").trim() || "New product",
    brand: "PETTO",
    category: body.category ?? "kibble",
    lifeStage: body.lifeStage ?? "adult",
    protein: String(body.protein ?? "").trim(),
    pricePerKg: Number(body.pricePerKg) || 0,
    variants,
    rating: 0,
    ratingCount: 0,
    image: String(body.image ?? ""),
    ingredients: parseIngredients(body.ingredients),
    guaranteedAnalysis: [],
    description: String(body.description ?? "").trim(),
    badge: body.badge ?? null,
    storefrontOptions: body.storefrontOptions
      ? {
          sizeChoice: Boolean(body.storefrontOptions.sizeChoice),
          subscriptionChoice: Boolean(body.storefrontOptions.subscriptionChoice),
        }
      : undefined,
  };
  store().products.unshift(product);
  return NextResponse.json(product, { status: 201 });
}

/** DELETE /api/admin/products — bulk delete, body: { ids: string[] }. */
export async function DELETE(req: Request) {
  const { ids } = await req.json();
  const wanted = new Set<string>(ids ?? []);
  const s = store();
  s.products = s.products.filter((p) => !wanted.has(p.id));
  return NextResponse.json({ ok: true });
}
