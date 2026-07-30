import { NextResponse } from "next/server";

import type { OrderStatus } from "@/generated/prisma/client";
import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { orderInclude, presentAdminOrder } from "@/lib/order-presenter";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

const STATUS: Record<string, OrderStatus> = {
  pending: "PENDING",
  paid: "PAID",
  processing: "PROCESSING",
  shipped: "SHIPPED",
  delivered: "DELIVERED",
  cancelled: "CANCELLED",
};
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

/**
 * Moves one order through an allowed status transition.
 * Approving payment updates the submitted payment record; cancelling restores
 * inventory; every successful transition appends an order history entry.
 */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("order.update");
    const { id } = await params;
    const body = await req.json();
    const nextStatus = STATUS[String(body.status)];
    if (!nextStatus) {
      return NextResponse.json({ error: "invalid status" }, { status: 400 });
    }
    const order = await prisma.order.findUnique({
      where: { orderNumber: id },
      include: { items: true, payments: { orderBy: { createdAt: "desc" } } },
    });
    if (!order) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (nextStatus === order.status) {
      const unchanged = await prisma.order.findUniqueOrThrow({
        where: { id: order.id },
        include: orderInclude,
      });
      return NextResponse.json(await presentAdminOrder(unchanged));
    }
    if (!TRANSITIONS[order.status].includes(nextStatus)) {
      return NextResponse.json(
        { error: `cannot change ${order.status} to ${nextStatus}` },
        { status: 409 },
      );
    }
    if (
      nextStatus === "PAID" &&
      !order.payments.some((payment) => payment.status === "SUBMITTED")
    ) {
      return NextResponse.json(
        { error: "no submitted payment to approve" },
        { status: 409 },
      );
    }

    const actor = await prisma.profile.findUnique({
      where: { id: auth.userId },
      select: { displayName: true },
    });
    const updated = await prisma.$transaction(async (tx) => {
      if (nextStatus === "PAID") {
        const payment = order.payments.find(
          (candidate) => candidate.status === "SUBMITTED",
        )!;
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "APPROVED",
            reviewedBy: auth.userId,
            reviewedAt: new Date(),
            reviewNote: String(body.note ?? "").trim() || null,
          },
        });
      }
      if (nextStatus === "CANCELLED") {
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
      }
      await tx.order.update({
        where: { id: order.id },
        data: { status: nextStatus },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: nextStatus,
          actorId: auth.userId,
          actorName: actor?.displayName || "Admin",
          note: String(body.note ?? "").trim() || null,
        },
      });
      return tx.order.findUniqueOrThrow({
        where: { id: order.id },
        include: orderInclude,
      });
    });
    return NextResponse.json(await presentAdminOrder(updated));
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

/**
 * Provides the single-order cancellation endpoint used by the admin UI.
 * It delegates to PATCH so cancellation validation, inventory restoration, and
 * status-history logging remain identical across both route methods.
 */
export async function DELETE(req: Request, context: Params) {
  return PATCH(
    new Request(req.url, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie: req.headers.get("cookie") ?? "" },
      body: JSON.stringify({ status: "cancelled", note: "ยกเลิกคำสั่งซื้อ" }),
    }),
    context,
  );
}
