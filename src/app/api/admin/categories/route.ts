import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";
import type { CategoryDef } from "@/app/products-data";

/** GET /api/admin/categories — product categories (also feeds the storefront). */
export async function GET() {
  return NextResponse.json(store().categories);
}

/** POST /api/admin/categories — create. Body: { th, label }. id is slugified from label. */
export async function POST(req: Request) {
  const body = await req.json();
  const th = String(body.th ?? "").trim();
  const label = String(body.label ?? "").trim();
  if (!th || !label) {
    return NextResponse.json(
      { error: "th and label are required" },
      { status: 400 },
    );
  }
  const s = store();
  let id = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!id) id = `cat-${s.categories.length + 1}`;
  while (s.categories.some((c) => c.id === id)) id = `${id}-2`;
  const category: CategoryDef = { id, label, th };
  s.categories.push(category);
  return NextResponse.json(category, { status: 201 });
}
