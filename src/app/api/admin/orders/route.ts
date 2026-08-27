import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { permanentlyDeleteOrders } from "@/lib/order-delete";
import { orderInclude, presentAdminOrders } from "@/lib/order-presenter";
import { orderStatusErrorMessage } from "@/lib/order-status";
import { prisma } from "@/lib/prisma";

/**
 * Returns all orders for the admin table, newest first.
 * Private payment-slip paths are converted to short-lived signed URLs only
 * after the caller passes the `order.read` permission check.
 */
export async function GET() {
  try {
    await requirePermission("order.read");
    const orders = await prisma.order.findMany({
      include: orderInclude,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(await presentAdminOrders(orders));
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

/**
 * Permanently deletes the selected orders from the database.
 */
export async function DELETE(req: Request) {
  try {
    const auth = await requirePermission("order.update");
    const { ids } = await req.json();
    const orderNumbers = Array.isArray(ids) ? ids.map(String) : [];
    if (!orderNumbers.length) {
      return NextResponse.json({ error: "no orders selected" }, { status: 400 });
    }

    const { deleted, missing } = await permanentlyDeleteOrders(
      orderNumbers,
      auth.userId,
    );
    if (!deleted.length) {
      return NextResponse.json(
        { error: "not found", deleted, missing },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true, deleted, missing });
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
