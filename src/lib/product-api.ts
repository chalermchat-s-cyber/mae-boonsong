import { NextResponse } from "next/server";

import type { Product } from "@/app/products-data";
import type { Prisma } from "@/generated/prisma/client";
import { AuthorizationError } from "@/lib/auth/authorization";

type ProductRecord = {
  id: string;
  data: unknown;
  variants: Array<{
    externalId: string;
    name: string;
    detail: string | null;
    price: number;
    stockOnHand: number;
  }>;
};

/**
 * Converts the normalized Prisma record back to the Product contract consumed
 * by the existing storefront and admin UI.
 */
export function presentProduct(record: ProductRecord): Product {
  const data =
    record.data && typeof record.data === "object"
      ? (record.data as Omit<Product, "id" | "variants">)
      : ({} as Omit<Product, "id" | "variants">);
  return {
    ...data,
    id: record.id,
    variants: record.variants.map((variant) => ({
      id: variant.externalId,
      name: variant.name,
      detail: variant.detail ?? undefined,
      price: variant.price,
      stock: variant.stockOnHand,
    })),
  };
}

/**
 * Converts shared authorization and Prisma constraint errors into API
 * responses while allowing unexpected failures to reach Next.js logging.
 */
export function productError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "P2002"
  ) {
    return NextResponse.json({ error: "ข้อมูลสินค้าซ้ำกับรายการที่มีอยู่" }, { status: 409 });
  }
  return null;
}

/** Normalizes an application value into a JSON value accepted by Prisma. */
export function asJsonInput(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
