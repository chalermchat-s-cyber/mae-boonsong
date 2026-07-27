"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Receipt,
  Repeat,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardOverview } from "@/lib/dashboard-overview";

const THB = new Intl.NumberFormat("th-TH");

const STATUS = {
  PENDING: { label: "รอชำระ", tone: "warning" },
  PAID: { label: "ชำระแล้ว", tone: "info" },
  PROCESSING: { label: "กำลังจัดเตรียม", tone: "info" },
  SHIPPED: { label: "จัดส่งแล้ว", tone: "info" },
  DELIVERED: { label: "สำเร็จ", tone: "success" },
  CANCELLED: { label: "ยกเลิก", tone: "muted" },
} as const;

const signed = (value: number, suffix = "%") =>
  `${value > 0 ? "+" : ""}${value}${suffix}`;

/** Renders the administrator overview from the protected dashboard API. */
export default function AdminDashboard() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/admin/dashboard")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) {
          throw new Error(body?.error || "โหลดภาพรวมร้านไม่สำเร็จ");
        }
        return body as DashboardOverview;
      })
      .then(setData)
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error ? reason.message : "โหลดภาพรวมร้านไม่สำเร็จ",
        ),
      );
  }, []);

  if (!data) {
    return (
      <>
        <PageHead eyebrow="Overview" title="ภาพรวมร้าน" />
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-28 rounded-lg" />
            ))}
          </div>
        )}
      </>
    );
  }

  const stats = [
    {
      label: "รายได้เดือนนี้",
      value: `฿${THB.format(data.stats.revenueMonth)}`,
      delta: signed(data.stats.revenueDelta),
      icon: TrendingUp,
    },
    {
      label: "ออเดอร์เดือนนี้",
      value: THB.format(data.stats.ordersMonth),
      delta: signed(data.stats.ordersDelta),
      icon: ShoppingBag,
    },
    {
      label: "สมาชิกรายรอบ",
      value: THB.format(data.stats.activeSubscribers),
      delta: signed(data.stats.subscriberDelta, ""),
      icon: Repeat,
    },
    {
      label: "ยอดเฉลี่ยต่อออเดอร์",
      value: `฿${THB.format(data.stats.aov)}`,
      delta: signed(data.stats.aovDelta),
      icon: Receipt,
    },
  ];
  const maxRevenue = Math.max(1, ...data.revenue7d.map((day) => day.revenue));
  const sevenDayTotal = data.revenue7d.reduce(
    (total, day) => total + day.revenue,
    0,
  );

  return (
    <>
      <PageHead eyebrow="Overview" title="ภาพรวมร้าน" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-lg border border-carbon/10 bg-paper p-4"
            >
              <div className="flex items-center justify-between">
                <Icon className="size-4 text-stone" aria-hidden />
                <span className="text-xs font-medium text-green-700">
                  {stat.delta}
                </span>
              </div>
              <p className="display mt-3 text-2xl tracking-tight text-carbon">
                {stat.value}
              </p>
              <p className="mt-0.5 text-xs text-stone">{stat.label}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-lg border border-carbon/10 bg-paper p-5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow text-stone">รายได้ 7 วัน</p>
            <p className="display text-lg text-carbon">
              ฿{THB.format(sevenDayTotal)}
            </p>
          </div>
          <div className="mt-5">
            <div className="flex h-40 items-end gap-2">
              {data.revenue7d.map((day) => (
                <div
                  key={day.date}
                  className="flex-1 rounded-t-sm bg-rust/80 transition-all hover:bg-rust"
                  style={{ height: `${(day.revenue / maxRevenue) * 100}%` }}
                  title={`฿${THB.format(day.revenue)}`}
                />
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              {data.revenue7d.map((day) => (
                <span
                  key={day.date}
                  className="flex-1 text-center text-[0.65rem] text-stone"
                >
                  {day.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-carbon/10 bg-paper p-5">
          <p className="eyebrow text-stone">สต็อกใกล้หมด</p>
          <ul className="mt-4 divide-y divide-carbon/10">
            {data.lowStock.map((item) => (
              <li
                key={`${item.name}-${item.variant}`}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <span className="min-w-0 truncate text-carbon">
                  {item.name}{" "}
                  <span className="text-stone">· {item.variant}</span>
                </span>
                <span className="ml-2 shrink-0 font-medium text-rust">
                  {item.stock} ชิ้น
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-carbon/10 bg-paper">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="eyebrow text-stone">ออเดอร์ล่าสุด</p>
          <Link
            href="/admin/orders"
            className="flex items-center gap-1 text-sm text-rust hover:underline"
          >
            ดูทั้งหมด <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-carbon/10 text-left text-xs text-stone">
                <th className="px-5 py-2.5 font-medium">ออเดอร์</th>
                <th className="px-3 py-2.5 font-medium">ลูกค้า</th>
                <th className="px-3 py-2.5 font-medium">วันที่</th>
                <th className="px-3 py-2.5 text-right font-medium">ยอด</th>
                <th className="px-5 py-2.5 font-medium">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-carbon/[0.07]">
              {data.recentOrders.map((order) => {
                const status = STATUS[order.status];
                return (
                  <tr
                    key={order.orderNumber}
                    className="hover:bg-carbon/[0.02]"
                  >
                    <td className="px-5 py-3 font-mono text-xs text-carbon">
                      {order.orderNumber}
                    </td>
                    <td className="px-3 py-3 text-carbon">{order.customer}</td>
                    <td className="px-3 py-3 text-stone">{order.date}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-carbon">
                      ฿{THB.format(order.total)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusPill tone={status.tone}>
                        {status.label}
                      </StatusPill>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
