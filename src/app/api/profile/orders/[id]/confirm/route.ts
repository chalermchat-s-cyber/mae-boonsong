import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

type Params = { params: Promise<{ id: string }> };

/** Demo session — must match /api/profile. TODO(auth): real session. */
const SESSION_CUSTOMER_ID = "c-201";

/**
 * POST /api/profile/orders/:id/confirm — ลูกค้ายืนยันรับสินค้า:
 * shipped → delivered พร้อม log ว่าลูกค้าเป็นคนยืนยัน
 */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const s = store();
  const user = s.customers.find((c) => c.id === SESSION_CUSTOMER_ID);
  const order = s.orders.find((o) => o.id === id);
  if (!user || !order || order.customer !== user.name) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (order.status !== "shipped") {
    return NextResponse.json(
      { error: "order is not in shipped state" },
      { status: 409 },
    );
  }
  order.status = "delivered";
  order.statusLog.push({
    status: "delivered",
    at: new Date().toISOString(),
    by: user.name,
    note: "ลูกค้ายืนยันรับสินค้า",
  });
  return NextResponse.json(order);
}
