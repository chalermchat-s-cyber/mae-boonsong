import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { orderInclude, presentOrder } from "@/lib/order-presenter";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await requirePermission("order.read");
    const orders = await prisma.order.findMany({
      include: orderInclude,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(orders.map(presentOrder));
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await requirePermission("order.update");
    const { ids } = await req.json();
    const orderNumbers = Array.isArray(ids) ? ids.map(String) : [];
    const orders = await prisma.order.findMany({
      where: {
        orderNumber: { in: orderNumbers },
        status: { in: ["PENDING", "PAID", "PROCESSING"] },
      },
      include: { items: true },
    });
    await prisma.$transaction(async (tx) => {
      for (const order of orders) {
        for (const item of order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stockOnHand: { increment: item.quantity } },
          });
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
              movementType: "in",
              note: `Cancel ${order.orderNumber}`,
              createdBy: auth.userId,
            },
          });
        }
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: "CANCELLED",
            statusHistory: {
              create: {
                status: "CANCELLED",
                actorId: auth.userId,
                actorName: "Admin",
                note: "ยกเลิกจาก bulk action",
              },
            },
          },
        });
      }
    });
    return NextResponse.json({ ok: true, cancelled: orders.length });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
