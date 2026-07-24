import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import type {
  AdminUser,
  LoginProvider,
  UserRole,
  UserStatus,
} from "@/app/admin/_data";
import { AuthorizationError } from "@/lib/auth/authorization";

export const UI_TO_DATABASE_ROLE: Record<Exclude<UserRole, "owner">, string> = {
  admin: "admin",
  staff: "warehouse",
  customer: "customer",
};

export function databaseRoleToUi(roleKeys: string[]): UserRole {
  if (roleKeys.includes("superadmin")) return "owner";
  if (roleKeys.includes("admin")) return "admin";
  if (
    roleKeys.some((role) =>
      ["warehouse", "customer-support", "content-manager"].includes(role),
    )
  ) {
    return "staff";
  }
  return "customer";
}

export function parseAccountInput(value: unknown) {
  const body = (value ?? {}) as Record<string, unknown>;
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const role = String(body.role ?? "staff") as UserRole;
  const status = String(body.status ?? "active") as UserStatus;
  const password = String(body.password ?? "");
  const confirmPassword = String(body.confirmPassword ?? "");
  if (!name || name.length > 120) throw new Error("INVALID_NAME");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error("INVALID_EMAIL");
  }
  if (!["admin", "staff", "customer"].includes(role)) {
    throw new Error("INVALID_ROLE");
  }
  if (!["active", "suspended"].includes(status)) {
    throw new Error("INVALID_STATUS");
  }
  if (password && (password.length < 8 || password.length > 72)) {
    throw new Error("INVALID_PASSWORD");
  }
  if (password !== confirmPassword) {
    throw new Error("PASSWORD_MISMATCH");
  }
  return {
    name,
    email,
    role: role as Exclude<UserRole, "owner">,
    status,
    password: password || null,
  };
}

function providerOf(user: User, fallback?: string | null): LoginProvider {
  const provider =
    String(user.app_metadata?.provider ?? user.identities?.[0]?.provider ?? fallback ?? "")
      .toLowerCase();
  return (["google", "facebook", "line"].includes(provider)
    ? provider
    : "email") as LoginProvider;
}

export function presentAccount(
  user: User,
  profile?: {
    displayName: string;
    status: "ACTIVE" | "SUSPENDED";
    authProvider: string | null;
    lastLoginAt: Date | null;
    lastDevice: string | null;
    roles: { role: { key: string } }[];
  },
): AdminUser {
  const metadataName = String(
    user.user_metadata?.display_name ??
      user.user_metadata?.full_name ??
      user.user_metadata?.name ??
      "",
  ).trim();
  const banned = Boolean(
    user.banned_until && new Date(user.banned_until).getTime() > Date.now(),
  );
  const loginAt = user.last_sign_in_at ?? profile?.lastLoginAt?.toISOString();
  return {
    id: user.id,
    name:
      profile?.displayName.trim() ||
      metadataName ||
      user.email?.split("@")[0] ||
      "Unknown user",
    email: user.email ?? "",
    role: databaseRoleToUi(profile?.roles.map(({ role }) => role.key) ?? []),
    status:
      banned || profile?.status === "SUSPENDED" ? "suspended" : "active",
    provider: providerOf(user, profile?.authProvider),
    lastLogin: loginAt ? loginAt.slice(0, 16).replace("T", " ") : "—",
    lastDevice: profile?.lastDevice || "ยังไม่เคยเข้าสู่ระบบ",
    joined: user.created_at.slice(0, 10),
  };
}

export function accountError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof Error) {
    const validation: Record<string, string> = {
      INVALID_NAME: "กรุณากรอกชื่อไม่เกิน 120 ตัวอักษร",
      INVALID_EMAIL: "รูปแบบอีเมลไม่ถูกต้อง",
      INVALID_ROLE: "บทบาทไม่ถูกต้อง",
      INVALID_STATUS: "สถานะบัญชีไม่ถูกต้อง",
      INVALID_PASSWORD: "รหัสผ่านต้องมี 8–72 ตัวอักษร",
      PASSWORD_MISMATCH: "รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน",
    };
    if (validation[error.message]) {
      return NextResponse.json({ error: validation[error.message] }, { status: 422 });
    }
  }
  console.error("Account API error", error);
  return NextResponse.json({ error: "จัดการบัญชีไม่สำเร็จ" }, { status: 500 });
}
