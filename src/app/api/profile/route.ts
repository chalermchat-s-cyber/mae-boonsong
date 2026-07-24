import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

/**
 * GET /api/profile — the signed-in customer's own profile + purchase history.
 * TODO(auth): resolve the customer from the real session once auth lands —
 * until then the demo session is customer c-201 (ธนกร มั่นคงศิริ).
 */
const SESSION_CUSTOMER_ID = "c-201";

export async function GET() {
  const s = store();
  const user = s.customers.find((c) => c.id === SESSION_CUSTOMER_ID);
  if (!user) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }
  const orders = s.orders.filter((o) => o.customer === user.name);
  return NextResponse.json({ user, orders });
}
