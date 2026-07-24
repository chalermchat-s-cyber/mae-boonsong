import type { Variant } from "@/app/products-data";

/* Payload parsers ที่ /api/admin/products (create + update) ใช้ร่วมกัน */

export function slugify(text: string, fallback: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

/** แปลง ingredients จาก textarea (บรรทัดละรายการ) หรือ array ตรงๆ */
export function parseIngredients(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string") {
    return value
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * สร้าง Variant[] จาก payload [{ id?, name, detail?, price, stock? }] —
 * id ที่ไม่ส่งมาจะ slug จากชื่อ และกันชนกันเองภายในสินค้า
 */
export function parseVariants(value: unknown): Variant[] {
  if (!Array.isArray(value)) return [];
  const used = new Set<string>();
  return value
    .map((raw, i): Variant | null => {
      const name = String(raw?.name ?? "").trim();
      if (!name) return null;
      let id = String(raw?.id ?? "").trim() || slugify(name, `v${i + 1}`);
      while (used.has(id)) id = `${id}-2`;
      used.add(id);
      const detail = String(raw?.detail ?? "").trim();
      return {
        id,
        name,
        detail: detail || undefined,
        price: Math.max(0, Number(raw?.price) || 0),
        stock: Math.max(0, Number(raw?.stock) || 0),
      } satisfies Variant;
    })
    .filter((v): v is Variant => v != null);
}
