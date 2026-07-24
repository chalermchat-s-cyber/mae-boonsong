import type { Prisma } from "@/generated/prisma/client";

type OrderRecord = Prisma.OrderGetPayload<{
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

export const orderInclude = {
  customer: true,
  items: true,
  payments: { orderBy: { createdAt: "desc" as const } },
  statusHistory: { orderBy: { createdAt: "asc" as const } },
} satisfies Prisma.OrderInclude;
