import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";
import { parseIngredients, parseVariants } from "@/lib/product-parse";

type Params = { params: Promise<{ id: string }> };

/**
 * PATCH /api/admin/products/:id — update editable fields.
 * `variants` (ถ้าส่งมา) แทนที่ทั้งชุด: ตัวที่ id ตรงกับของเดิมจะ "คงยอดสต๊อกตั้งต้น"
 * ไว้ (สต๊อกเปลี่ยนได้ทาง stock ledger เท่านั้น) — ตัวใหม่เริ่มที่ 0
 */
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const product = store().products.find((p) => p.id === id);
  if (!product) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (typeof body.name === "string" && body.name.trim()) product.name = body.name.trim();
  if (typeof body.nameEn === "string" && body.nameEn.trim()) product.nameEn = body.nameEn.trim();
  if (body.category) product.category = body.category;
  if (body.lifeStage) product.lifeStage = body.lifeStage;
  if (body.pricePerKg != null) product.pricePerKg = Number(body.pricePerKg) || 0;
  if (body.badge !== undefined) product.badge = body.badge || null;
  if (body.image !== undefined) product.image = String(body.image ?? "");
  if (body.protein !== undefined) product.protein = String(body.protein ?? "").trim();
  if (body.description !== undefined) product.description = String(body.description ?? "").trim();
  if (body.ingredients !== undefined) {
    product.ingredients = parseIngredients(body.ingredients);
  }
  if (body.variants !== undefined) {
    const next = parseVariants(body.variants);
    if (next.length === 0) {
      return NextResponse.json(
        { error: "ต้องมีอย่างน้อย 1 ตัวเลือก (variant)" },
        { status: 400 },
      );
    }
    const existing = new Map(product.variants.map((v) => [v.id, v]));
    product.variants = next.map((v) => ({
      ...v,
      // ตัวเดิมคงยอดตั้งต้นไว้ — ห้ามแก้สต๊อกผ่าน endpoint นี้
      stock: existing.get(v.id)?.stock ?? 0,
    }));
  }
  if (body.storefrontOptions) {
    product.storefrontOptions = {
      sizeChoice: Boolean(body.storefrontOptions.sizeChoice),
      subscriptionChoice: Boolean(body.storefrontOptions.subscriptionChoice),
    };
  }
  return NextResponse.json(product);
}

/** DELETE /api/admin/products/:id */
export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  const s = store();
  s.products = s.products.filter((p) => p.id !== id);
  return NextResponse.json({ ok: true });
}
