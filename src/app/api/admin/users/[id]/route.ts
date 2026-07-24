import { NextResponse } from "next/server";

import {
  accountError,
  parseAccountInput,
  presentAccount,
  UI_TO_DATABASE_ROLE,
} from "@/lib/account-api";
import { requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestAudit } from "@/lib/taxonomy-api";

type Params = { params: Promise<{ id: string }> };

/** Updates Auth identity metadata and the matching Prisma profile/RBAC assignment. */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("user.manage");
    const { id } = await params;
    const input = parseAccountInput(await req.json());
    const target = await prisma.profile.findUnique({
      where: { id },
      select: {
        displayName: true,
        email: true,
        status: true,
        authProvider: true,
        lastLoginAt: true,
        lastDevice: true,
        roles: { select: { role: { select: { id: true, key: true } } } },
      },
    });
    if (!target) {
      return NextResponse.json({ error: "ไม่พบบัญชี" }, { status: 404 });
    }
    const currentRoleKeys = target.roles.map(({ role }) => role.key);
    if (currentRoleKeys.includes("superadmin")) {
      return NextResponse.json(
        { error: "ไม่สามารถแก้ไข Superadmin จากหน้านี้ได้" },
        { status: 403 },
      );
    }
    if (
      input.role === "admin" &&
      !auth.roles.includes("superadmin")
    ) {
      return NextResponse.json(
        { error: "เฉพาะ Superadmin เท่านั้นที่กำหนดบทบาท Admin ได้" },
        { status: 403 },
      );
    }
    if (
      currentRoleKeys.includes("admin") &&
      !auth.roles.includes("superadmin")
    ) {
      return NextResponse.json(
        { error: "เฉพาะ Superadmin เท่านั้นที่แก้ไข Admin ได้" },
        { status: 403 },
      );
    }
    if (id === auth.userId && input.status === "suspended") {
      return NextResponse.json(
        { error: "ไม่สามารถระงับบัญชีที่กำลังใช้งานอยู่" },
        { status: 409 },
      );
    }
    const role = await prisma.role.findUnique({
      where: { key: UI_TO_DATABASE_ROLE[input.role] },
      select: { id: true, key: true },
    });
    if (!role) {
      return NextResponse.json({ error: "ไม่พบบทบาทใน RBAC" }, { status: 409 });
    }
    const supabase = createAdminClient();
    const { data: existing, error: getError } =
      await supabase.auth.admin.getUserById(id);
    if (getError || !existing.user) {
      return NextResponse.json(
        { error: getError?.message ?? "ไม่พบบัญชี Authentication" },
        { status: getError?.status ?? 404 },
      );
    }
    const { data: updated, error: updateError } =
      await supabase.auth.admin.updateUserById(id, {
        email: input.email,
        ...(input.password ? { password: input.password } : {}),
        user_metadata: {
          ...existing.user.user_metadata,
          display_name: input.name,
        },
        app_metadata: {
          ...existing.user.app_metadata,
          role: role.key,
          roles: [role.key],
        },
        ban_duration: input.status === "suspended" ? "876000h" : "none",
      });
    if (updateError || !updated.user) {
      return NextResponse.json(
        { error: updateError?.message ?? "แก้ไข Authentication ไม่สำเร็จ" },
        { status: updateError?.status ?? 400 },
      );
    }

    const audit = requestAudit(req);
    const profile = await prisma.$transaction(async (tx) => {
      const changed = await tx.profile.update({
        where: { id },
        data: {
          email: input.email,
          displayName: input.name,
          status: input.status === "suspended" ? "SUSPENDED" : "ACTIVE",
        },
      });
      await tx.userRole.deleteMany({ where: { userId: id } });
      await tx.userRole.create({
        data: { userId: id, roleId: role.id, grantedBy: auth.userId },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "account.update",
          entityType: "Profile",
          entityId: id,
          before: {
            email: target.email,
            name: target.displayName,
            roles: currentRoleKeys,
            status: target.status,
          },
          after: {
            email: input.email,
            name: input.name,
            role: role.key,
            status: input.status,
          },
          ...audit,
        },
      });
      return changed;
    });
    return NextResponse.json(
      presentAccount(updated.user, { ...profile, roles: [{ role }] }),
    );
  } catch (error) {
    return accountError(error);
  }
}

/** Deletes one account using the same protected bulk-delete implementation. */
export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  const url = new URL("/api/admin/users", req.url);
  const forwarded = new Request(url, {
    method: "DELETE",
    headers: req.headers,
    body: JSON.stringify({ ids: [id] }),
  });
  const { DELETE: deleteMany } = await import("../route");
  return deleteMany(forwarded);
}
