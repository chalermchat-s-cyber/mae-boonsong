import { NextResponse } from "next/server";

import { orderInclude, presentOrder } from "@/lib/order-presenter";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const order = await prisma.order.findFirst({
    where: { orderNumber: id, customerId: userId },
  });
  if (!order) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (order.status !== "SHIPPED") {
    return NextResponse.json(
      { error: "order is not in shipped state" },
      { status: 409 },
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { status: "DELIVERED" },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: "DELIVERED",
        actorId: userId,
        actorName: String(data.claims.email ?? "Customer"),
        note: "ลูกค้ายืนยันรับสินค้าแล้ว",
      },
    });
    return tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: orderInclude,
    });
  });
  return NextResponse.json(presentOrder(updated));
}
