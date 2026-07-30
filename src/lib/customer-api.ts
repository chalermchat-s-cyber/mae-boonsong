import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import type { Customer, LoginProvider } from "@/app/admin/_data";
import { AuthorizationError } from "@/lib/auth/authorization";

export function parseCustomerInput(value: unknown) {
  const body = (value ?? {}) as Record<string, unknown>;
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!name || name.length > 120) throw new Error("INVALID_NAME");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error("INVALID_EMAIL");
  }
  return { name, email, subscriber: Boolean(body.subscriber) };
}

function providerOf(user: User, fallback?: string | null): LoginProvider {
  const provider = String(
    user.app_metadata?.provider ?? user.identities?.[0]?.provider ?? fallback ?? "",
  ).toLowerCase();
  return (["google", "facebook", "line"].includes(provider)
    ? provider
    : "email") as LoginProvider;
}

export function presentCustomer(
  profile: {
    id: string;
    email: string | null;
    displayName: string;
    subscriber: boolean;
    authProvider: string | null;
    lastLoginAt: Date | null;
    lastDevice: string | null;
    createdAt: Date;
  },
  authUser: User | undefined,
  orderSummary?: { count: number; spent: number },
): Customer {
  const loginAt = authUser?.last_sign_in_at ?? profile.lastLoginAt?.toISOString();
  return {
    id: profile.id,
    name:
      profile.displayName ||
      String(authUser?.user_metadata?.display_name ?? "").trim() ||
      profile.email?.split("@")[0] ||
      "Unknown customer",
    email: authUser?.email ?? profile.email ?? "",
    orders: orderSummary?.count ?? 0,
    spent: orderSummary?.spent ?? 0,
    subscriber: profile.subscriber,
    joined: (authUser?.created_at ?? profile.createdAt.toISOString()).slice(0, 10),
    provider: authUser ? providerOf(authUser, profile.authProvider) : "email",
    lastLogin: loginAt ? loginAt.slice(0, 16).replace("T", " ") : "—",
    lastDevice: profile.lastDevice || "ยังไม่เคยเข้าสู่ระบบ",
  };
}

export function customerError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      {
        error:
          error.status === 403
            ? "บัญชีปัจจุบันไม่มีสิทธิ์จัดการลูกค้า กรุณาเข้าสู่ระบบด้วย Admin หรือ Superadmin"
            : error.message,
      },
      { status: error.status },
    );
  }
  if (error instanceof Error) {
    const validation: Record<string, string> = {
      INVALID_NAME: "กรุณากรอกชื่อไม่เกิน 120 ตัวอักษร",
      INVALID_EMAIL: "รูปแบบอีเมลไม่ถูกต้อง",
    };
    if (validation[error.message]) {
      return NextResponse.json({ error: validation[error.message] }, { status: 422 });
    }
  }
  console.error("Customer API error", error);
  return NextResponse.json({ error: "จัดการข้อมูลลูกค้าไม่สำเร็จ" }, { status: 500 });
}
