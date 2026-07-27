import type { Prisma } from "@/generated/prisma/client";
import { createAdminClient } from "@/lib/supabase/admin";

export type OrderRecord = Prisma.OrderGetPayload<{
  include: {
    customer: true;
    items: true;
    payments: { orderBy: { createdAt: "desc" } };
    statusHistory: { orderBy: { createdAt: "asc" } };
  };
}>;

const STATUS = {
  PENDING: "pending",
  PAID: "paid",
  PROCESSING: "paid",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
} as const;

export function presentOrder(order: OrderRecord) {
  const payment = order.payments[0];
  return {
    id: order.orderNumber,
    customer: order.customer.displayName,
    date: order.createdAt.toISOString().slice(0, 10),
    items: order.items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: order.subtotal,
    discount: order.discount,
    promoCode: order.promoCode,
    shipping: order.shipping,
    total: order.total,
    status: STATUS[order.status],
    subscription: order.subscription,
    lines: order.items.map((item) => ({
      name: item.name,
      qty: item.quantity,
      image: item.image,
    })),
    payment: {
      method:
        payment?.method === "PROMPTPAY"
          ? "promptpay"
          : payment?.method === "BANK"
            ? "bank"
            : null,
      slipUrl: payment?.slipPath ?? null,
      status: payment?.status.toLowerCase() ?? null,
    },
    statusLog: order.statusHistory.map((entry) => ({
      status: STATUS[entry.status],
      at: entry.createdAt.toISOString(),
      by: entry.actorName,
      note: entry.note ?? undefined,
    })),
    delivery: order.delivery,
  };
}

/**
 * Converts order records into the admin API response shape and replaces each
 * private payment-slip storage path with a short-lived signed URL.
 *
 * This keeps the `payment-slips` bucket private while allowing authorized
 * administrators to preview slips for ten minutes. If URL signing fails, the
 * order data is still returned without exposing the underlying storage object.
 */
export async function presentAdminOrders(orders: OrderRecord[]) {
  const presented = orders.map(presentOrder);
  const paths = [
    ...new Set(
      orders
        .map((order) => order.payments[0]?.slipPath)
        .filter((path): path is string => Boolean(path)),
    ),
  ];
  if (!paths.length) return presented;

  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("payment-slips")
    .createSignedUrls(paths, 10 * 60);
  if (error) {
    console.error("payment slip signing failed", error);
    return presented;
  }
  const signedByPath = new Map(
    data.map((entry) => [entry.path, entry.signedUrl]),
  );

  return presented.map((order, index) => {
    const path = orders[index].payments[0]?.slipPath;
    return path
      ? {
          ...order,
          payment: {
            ...order.payment,
            slipUrl: signedByPath.get(path) ?? null,
          },
        }
      : order;
  });
}

/**
 * Signs and presents one order by delegating to the batch implementation.
 * Use this after an admin updates an order so the returned slip preview follows
 * the same private-storage rules as the order-list endpoint.
 */
export async function presentAdminOrder(order: OrderRecord) {
  return (await presentAdminOrders([order]))[0];
}

export const orderInclude = {
  customer: true,
  items: true,
  payments: { orderBy: { createdAt: "desc" as const } },
  statusHistory: { orderBy: { createdAt: "asc" as const } },
} satisfies Prisma.OrderInclude;
