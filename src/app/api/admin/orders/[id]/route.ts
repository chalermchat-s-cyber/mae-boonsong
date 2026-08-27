import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { permanentlyDeleteOrders } from "@/lib/order-delete";
import { orderInclude, presentAdminOrder } from "@/lib/order-presenter";
import {
  canTransition,
  orderStatusErrorMessage,
  parseUiOrderStatus,
  UI_TO_DB,
} from "@/lib/order-status";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

/**
 * Moves one order through an allowed status transition.
 * Approving payment updates the submitted payment record when one exists;
 * cancelling restores inventory; every successful transition appends an order
 * history entry.
 */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("order.update");
    const { id } = await params;
    const body = await req.json();
    const uiStatus = parseUiOrderStatus(body.status);
    if (!uiStatus) {
      return NextResponse.json({ error: "invalid status" }, { status: 400 });
    }
    const nextStatus = UI_TO_DB[uiStatus];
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
    if (!canTransition(order.status, nextStatus)) {
      return NextResponse.json(
        { error: `cannot change ${order.status} to ${nextStatus}` },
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
        );
        if (payment) {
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
 * Permanently deletes one order from the database.
 */
export async function DELETE(_req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("order.update");
    const { id } = await params;
    const { deleted, missing } = await permanentlyDeleteOrders([id], auth.userId);
    if (!deleted.length) {
      return NextResponse.json({ error: "not found", missing }, { status: 404 });
    }
    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: orderStatusErrorMessage(error.message) },
        { status: error.status },
      );
    }
    throw error;
  }
}
