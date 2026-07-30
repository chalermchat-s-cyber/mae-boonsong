import { NextResponse } from "next/server";

import type { LoginProvider } from "@/app/admin/_data";
import { orderInclude, presentOrder } from "@/lib/order-presenter";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { id: userId },
    include: {
      orders: {
        include: orderInclude,
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!profile) {
    return NextResponse.json({ error: "profile not found" }, { status: 404 });
  }

  const providerName = String(
    claimsData.claims.app_metadata?.provider ?? "email",
  );
  const provider: LoginProvider =
    providerName === "google" || providerName === "facebook"
      ? providerName
      : "email";
  const completed = profile.orders.filter((order) =>
    ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.status),
  );

  return NextResponse.json({
    user: {
      id: profile.id,
      name: profile.displayName || String(claimsData.claims.email ?? ""),
      email: String(claimsData.claims.email ?? ""),
      orders: profile.orders.length,
      spent: completed.reduce((sum, order) => sum + order.total, 0),
      subscriber: profile.orders.some((order) => order.subscription),
      joined: profile.createdAt.toISOString().slice(0, 10),
      provider,
      lastLogin: "",
      lastDevice: "",
    },
    orders: profile.orders.map(presentOrder),
  });
}
