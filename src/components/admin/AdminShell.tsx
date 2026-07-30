"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Boxes,
  ReceiptText,
  Users,
  UserCog,
  Images,
  Tag,
  Tags,
  Settings,
  ArrowUpRight,
  LogOut,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/admin", label: "ภาพรวม", en: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "สินค้า", en: "Products", icon: Package },
  { href: "/admin/taxonomy", label: "หมวดหมู่", en: "Taxonomy", icon: Tags },
  { href: "/admin/stock", label: "สต๊อก", en: "Stock", icon: Boxes },
  { href: "/admin/orders", label: "ออเดอร์", en: "Orders", icon: ReceiptText },
  { href: "/admin/customers", label: "ลูกค้า", en: "Customers", icon: Users },
  { href: "/admin/users", label: "ผู้ใช้", en: "Users", icon: UserCog },
  { href: "/admin/media", label: "มีเดีย", en: "Media", icon: Images },
  { href: "/admin/promotions", label: "โปรโมชัน", en: "Promotions", icon: Tag },
  { href: "/admin/settings", label: "ตั้งค่า", en: "Settings", icon: Settings },
];

const NAV_PERMISSION: Record<string, string> = {
  Dashboard: "dashboard.read",
  Products: "product.read",
  Taxonomy: "taxonomy.read",
  Stock: "stock.read",
  Orders: "order.read",
  Customers: "customer.read",
  Users: "user.read",
  Media: "media.read",
  Promotions: "promotion.read",
  Settings: "settings.read",
};

export function AdminShell({
  children,
  admin,
}: {
  children: React.ReactNode;
  admin: {
    name: string;
    role: string;
    roles: string[];
    permissions: string[];
  };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);
  const fullAccess =
    admin.roles.includes("superadmin") || admin.roles.includes("admin");
  const navigation = NAV.filter(
    (item) =>
      fullAccess || admin.permissions.includes(NAV_PERMISSION[item.en]),
  );
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  const signOut = async () => {
    setSigningOut(true);
    const { error } = await createClient().auth.signOut({ scope: "local" });
    if (error) {
      setSigningOut(false);
      return;
    }
    router.replace("/signin");
    router.refresh();
  };

  return (
    <div className="min-h-[100dvh] bg-bone text-carbon">
      <div className="flex">
        {/* ── sidebar (desktop) ── */}
        <aside className="sticky top-0 hidden h-[100dvh] w-60 shrink-0 flex-col border-r border-carbon/10 bg-paper px-4 py-6 lg:flex">
          <Link href="/admin" className="mb-8 flex items-baseline gap-2 px-2">
            <span className="display text-xl tracking-tight text-carbon">PETTO</span>
            <span className="eyebrow text-rust">หลังบ้าน</span>
          </Link>

          <nav className="flex flex-1 flex-col gap-0.5">
            {navigation.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-carbon text-bone"
                      : "text-stone hover:bg-carbon/[0.04] hover:text-carbon",
                  )}
                >
                  <Icon className={cn("size-4", active ? "text-bone" : "text-stone group-hover:text-rust")} />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <Link
            href="/"
            className="mt-4 flex items-center justify-between rounded-md border border-carbon/10 px-3 py-2 text-sm text-stone transition-colors hover:border-rust/40 hover:text-carbon"
          >
            ดูหน้าร้าน
            <ArrowUpRight className="size-4" />
          </Link>

          {/* ── admin profile ── */}
          <div className="mt-3 flex items-center gap-3 rounded-md border border-carbon/10 bg-bone px-3 py-2.5">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-carbon text-xs font-bold text-bone">
              {admin.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-carbon">
                {admin.name}
              </p>
              <p className="truncate text-xs text-stone">{admin.role}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={signingOut}
              title="ออกจากระบบ"
              aria-label="ออกจากระบบ"
              className="grid size-8 shrink-0 place-items-center rounded-md text-stone transition-colors hover:bg-carbon/[0.05] hover:text-rust disabled:cursor-wait disabled:opacity-50"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </aside>

        {/* ── main ── */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* mobile top nav */}
          <div className="sticky top-0 z-20 flex items-center gap-4 overflow-x-auto border-b border-carbon/10 bg-paper px-4 py-3 lg:hidden">
            <Link href="/admin" className="flex items-baseline gap-1.5 pr-2">
              <span className="display text-lg text-carbon">PETTO</span>
              <span className="eyebrow text-rust">หลังบ้าน</span>
            </Link>
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap text-sm font-medium transition-colors",
                  isActive(item.href) ? "text-rust" : "text-stone hover:text-carbon",
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <main className="flex-1 px-5 py-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}

/* ── shared bits ── */

export function PageHead({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow text-rust">{eyebrow}</p>
        <h1 className="display mt-1 text-3xl tracking-tight text-carbon">{title}</h1>
      </div>
      {action}
    </div>
  );
}

const TONE: Record<string, string> = {
  success: "bg-green-600/10 text-green-700",
  warning: "bg-rust/10 text-rust",
  info: "bg-carbon/[0.06] text-carbon",
  muted: "bg-carbon/[0.05] text-stone",
};

export function StatusPill({ tone, children }: { tone: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONE[tone] ?? TONE.muted,
      )}
    >
      {children}
    </span>
  );
}
