import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";

const PAYMENT_SLIPS_BUCKET = "payment-slips";

type OrderForDelete = Prisma.OrderGetPayload<{
  include: {
    items: true;
    payments: true;
    redemption: true;
  };
}>;

async function restoreStockForOrder(
  tx: Prisma.TransactionClient,
  order: OrderForDelete,
  actorId: string,
) {
  if (order.status === "CANCELLED") return;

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
        note: `Delete ${order.orderNumber}`,
        createdBy: actorId,
      },
    });
  }
}

async function removePaymentSlips(paths: string[]) {
  if (!paths.length) return;
  try {
    const admin = createAdminClient();
    await admin.storage.from(PAYMENT_SLIPS_BUCKET).remove(paths);
  } catch (error) {
    console.error("payment slip cleanup failed", error);
  }
}

/**
 * Permanently deletes orders and their related records.
 * Non-cancelled orders have stock restored first; promotion usage is decremented
 * when a redemption exists; payment-slip files are removed after the DB delete.
 */
export async function permanentlyDeleteOrders(
  orderNumbers: string[],
  actorId: string,
) {
  const uniqueNumbers = [...new Set(orderNumbers.map(String))];
  const orders = await prisma.order.findMany({
    where: { orderNumber: { in: uniqueNumbers } },
    include: {
      items: true,
      payments: true,
      redemption: true,
    },
  });
  const foundNumbers = new Set(orders.map((order) => order.orderNumber));
  const missing = uniqueNumbers.filter((orderNumber) => !foundNumbers.has(orderNumber));
  if (!orders.length) {
    return { deleted: [] as string[], missing };
  }

  const slipPaths = [
    ...new Set(
      orders.flatMap((order) =>
        order.payments.map((payment) => payment.slipPath).filter(Boolean),
      ),
    ),
  ];
  await prisma.$transaction(async (tx) => {
    for (const order of orders) {
      await restoreStockForOrder(tx, order, actorId);
      if (order.redemption) {
        await tx.promotion.updateMany({
          where: {
            code: order.redemption.promotionCode,
            usageCount: { gt: 0 },
          },
          data: { usageCount: { decrement: 1 } },
        });
      }
    }
    await tx.order.deleteMany({
      where: { orderNumber: { in: orders.map((order) => order.orderNumber) } },
    });
  });

  await removePaymentSlips(slipPaths);

  return {
    deleted: orders.map((order) => order.orderNumber),
    missing,
  };
}
