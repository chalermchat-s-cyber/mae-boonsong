import type { OrderStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const REVENUE_STATUSES: OrderStatus[] = [
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

export type DashboardOverview = {
  stats: {
    revenueMonth: number;
    ordersMonth: number;
    activeSubscribers: number;
    aov: number;
    revenueDelta: number;
    ordersDelta: number;
    subscriberDelta: number;
    aovDelta: number;
  };
  revenue7d: { date: string; label: string; revenue: number }[];
  lowStock: { name: string; variant: string; stock: number }[];
  recentOrders: {
    orderNumber: string;
    customer: string;
    date: string;
    total: number;
    status: OrderStatus;
  }[];
};

const percentChange = (current: number, previous: number) =>
  previous === 0
    ? current > 0
      ? 100
      : 0
    : Math.round(((current - previous) / previous) * 100);

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

/**
 * Aggregates the live commerce metrics rendered by the administrator overview.
 */
export async function getDashboardOverview(): Promise<DashboardOverview> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const previousMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    1,
  );
  const sevenDayStart = new Date(now);
  sevenDayStart.setHours(0, 0, 0, 0);
  sevenDayStart.setDate(sevenDayStart.getDate() - 6);

  const [periodOrders, activeSubscribers, previousActiveSubscribers, lowStock, recentOrders] =
    await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: previousMonthStart } },
        select: { total: true, status: true, createdAt: true },
      }),
      prisma.subscription.count({ where: { status: "ACTIVE" } }),
      prisma.subscription.count({
        where: {
          status: "ACTIVE",
          createdAt: { lt: monthStart },
        },
      }),
      prisma.productVariant.findMany({
        where: {
          active: true,
          product: { active: true },
          stockOnHand: { lte: 40 },
        },
        orderBy: [{ stockOnHand: "asc" }, { updatedAt: "desc" }],
        take: 6,
        select: {
          name: true,
          stockOnHand: true,
          product: { select: { data: true } },
        },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          orderNumber: true,
          total: true,
          status: true,
          createdAt: true,
          customer: { select: { displayName: true, email: true } },
        },
      }),
    ]);

  const currentOrders = periodOrders.filter(
    (order) => order.createdAt >= monthStart,
  );
  const previousOrders = periodOrders.filter(
    (order) => order.createdAt < monthStart,
  );
  const currentRevenueOrders = currentOrders.filter((order) =>
    REVENUE_STATUSES.includes(order.status),
  );
  const previousRevenueOrders = previousOrders.filter((order) =>
    REVENUE_STATUSES.includes(order.status),
  );
  const revenueMonth = sum(currentRevenueOrders.map((order) => order.total));
  const previousRevenue = sum(
    previousRevenueOrders.map((order) => order.total),
  );
  const ordersMonth = currentOrders.filter(
    (order) => order.status !== "CANCELLED",
  ).length;
  const previousOrderCount = previousOrders.filter(
    (order) => order.status !== "CANCELLED",
  ).length;
  const aov =
    currentRevenueOrders.length > 0
      ? Math.round(revenueMonth / currentRevenueOrders.length)
      : 0;
  const previousAov =
    previousRevenueOrders.length > 0
      ? Math.round(previousRevenue / previousRevenueOrders.length)
      : 0;

  const revenue7d = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(sevenDayStart);
    day.setDate(day.getDate() + index);
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    return {
      date: day.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat("th-TH", { weekday: "short" }).format(day),
      revenue: sum(
        periodOrders
          .filter(
            (order) =>
              order.createdAt >= day &&
              order.createdAt < nextDay &&
              REVENUE_STATUSES.includes(order.status),
          )
          .map((order) => order.total),
      ),
    };
  });

  return {
    stats: {
      revenueMonth,
      ordersMonth,
      activeSubscribers,
      aov,
      revenueDelta: percentChange(revenueMonth, previousRevenue),
      ordersDelta: percentChange(ordersMonth, previousOrderCount),
      subscriberDelta: activeSubscribers - previousActiveSubscribers,
      aovDelta: percentChange(aov, previousAov),
    },
    revenue7d,
    lowStock: lowStock.map((variant) => {
      const product = variant.product.data as { nameEn?: string; name?: string };
      return {
        name: product.nameEn ?? product.name ?? "Product",
        variant: variant.name,
        stock: variant.stockOnHand,
      };
    }),
    recentOrders: recentOrders.map((order) => ({
      orderNumber: order.orderNumber,
      customer:
        order.customer.displayName || order.customer.email || "Customer",
      date: order.createdAt.toISOString().slice(0, 10),
      total: order.total,
      status: order.status,
    })),
  };
}

