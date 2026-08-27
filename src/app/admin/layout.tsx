import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/AdminShell";
import {
  AuthorizationError,
  getAuthorizationContext,
} from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: { absolute: "หลังบ้าน · Mae Boonsong" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let authorization;
  try {
    authorization = await getAuthorizationContext();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect(error.status === 401 ? "/signin?next=/admin" : "/profile");
    }
    throw error;
  }
  if (
    !authorization.roles.includes("superadmin") &&
    !authorization.roles.includes("admin") &&
    !authorization.permissions.includes("dashboard.read")
  ) {
    redirect("/profile");
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const profile = claims?.sub
    ? await prisma.profile.findUnique({
        where: { id: authorization.userId },
        select: {
          displayName: true,
          email: true,
          roles: {
            where: {
              role: { active: true },
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            select: { role: { select: { name: true } } },
          },
        },
      })
    : null;
  const metadata = claims?.user_metadata as
    | { display_name?: string; full_name?: string }
    | undefined;
  const fallbackRole = (claims?.app_metadata as { role?: string } | undefined)
    ?.role;

  return (
    <AdminShell
      admin={{
        name:
          profile?.displayName ||
          metadata?.display_name ||
          metadata?.full_name ||
          profile?.email ||
          (typeof claims?.email === "string" ? claims.email : "Admin"),
        role: profile?.roles[0]?.role.name || fallbackRole || "Admin",
        roles: authorization.roles,
        permissions: authorization.permissions,
      }}
    >
      {children}
    </AdminShell>
  );
}
