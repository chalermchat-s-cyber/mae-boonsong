import Link from "next/link";
import { ArrowUpRight, TrendingUp, ShoppingBag, Repeat, Receipt } from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import {
  DASHBOARD_STATS,
  ORDERS,
  ORDER_STATUS,
  REVENUE_7D,
  thb,
} from "./_data";
import { PRODUCTS } from "../products-data";

const STATS = [
  { label: "รายได้เดือนนี้", value: `฿${thb(DASHBOARD_STATS.revenueMonth)}`, delta: "+18%", icon: TrendingUp },
  { label: "ออเดอร์เดือนนี้", value: thb(DASHBOARD_STATS.ordersMonth), delta: "+12%", icon: ShoppingBag },
  { label: "สมาชิกรายรอบ", value: thb(DASHBOARD_STATS.activeSubscribers), delta: "+24", icon: Repeat },
  { label: "ยอดเฉลี่ยต่อออเดอร์", value: `฿${thb(DASHBOARD_STATS.aov)}`, delta: "+4%", icon: Receipt },
];

export default function AdminDashboard() {
  const max = Math.max(...REVENUE_7D);
  const lowStock = PRODUCTS.flatMap((p) =>
    p.variants
      .filter((v) => v.stock <= 40)
      .map((v) => ({ name: p.nameEn, size: v.name, stock: v.stock })),
  ).slice(0, 6);

  return (
    <>
      <PageHead eyebrow="Overview" title="ภาพรวมร้าน" />

      {/* stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-lg border border-carbon/10 bg-paper p-4">
              <div className="flex items-center justify-between">
                <Icon className="size-4 text-stone" />
                <span className="text-xs font-medium text-green-700">{s.delta}</span>
              </div>
              <p className="display mt-3 text-2xl tracking-tight text-carbon">{s.value}</p>
              <p className="mt-0.5 text-xs text-stone">{s.label}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {/* revenue chart */}
        <div className="rounded-lg border border-carbon/10 bg-paper p-5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow text-stone">รายได้ 7 วัน</p>
            <p className="display text-lg text-carbon">฿{thb(REVENUE_7D.reduce((a, b) => a + b, 0))}</p>
          </div>
          <div className="mt-5">
            <div className="flex h-40 items-end gap-2">
              {REVENUE_7D.map((v, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm bg-rust/80 transition-all hover:bg-rust"
                  style={{ height: `${(v / max) * 100}%` }}
                  title={`฿${thb(v)}`}
                />
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              {["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"].map((d, i) => (
                <span key={i} className="flex-1 text-center text-[0.65rem] text-stone">{d}</span>
              ))}
            </div>
          </div>
        </div>

        {/* low stock */}
        <div className="rounded-lg border border-carbon/10 bg-paper p-5">
          <p className="eyebrow text-stone">สต๊อกใกล้หมด</p>
          <ul className="mt-4 divide-y divide-carbon/10">
            {lowStock.map((it, i) => (
              <li key={i} className="flex items-center justify-between py-2.5 text-sm">
                <span className="min-w-0 truncate text-carbon">
                  {it.name} <span className="text-stone">· {it.size}</span>
                </span>
                <span className="ml-2 shrink-0 font-medium text-rust">{it.stock} ชิ้น</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* recent orders */}
      <div className="mt-4 rounded-lg border border-carbon/10 bg-paper">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="eyebrow text-stone">ออเดอร์ล่าสุด</p>
          <Link href="/admin/orders" className="flex items-center gap-1 text-sm text-rust hover:underline">
            ดูทั้งหมด <ArrowUpRight className="size-3.5" />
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
              {ORDERS.slice(0, 6).map((o) => (
                <tr key={o.id} className="hover:bg-carbon/[0.02]">
                  <td className="px-5 py-3 font-mono text-xs text-carbon">{o.id}</td>
                  <td className="px-3 py-3 text-carbon">{o.customer}</td>
                  <td className="px-3 py-3 text-stone">{o.date}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-carbon">฿{thb(o.total)}</td>
                  <td className="px-5 py-3">
                    <StatusPill tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].th}</StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
