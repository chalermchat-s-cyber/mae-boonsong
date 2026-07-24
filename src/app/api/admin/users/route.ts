import { NextResponse } from "next/server";

import {
  accountError,
  parseAccountInput,
  presentAccount,
  UI_TO_DATABASE_ROLE,
} from "@/lib/account-api";
import { requirePermission } from "@/lib/auth/authorization";
import { sendAccountInvite } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestAudit } from "@/lib/taxonomy-api";

/** Lists Supabase Authentication users enriched with Prisma profile and RBAC data. */
export async function GET() {
  try {
    await requirePermission("user.read");
    const supabase = createAdminClient();
    const authUsers = [];
    for (let page = 1; ; page += 1) {
      const { data, error } = await supabase.auth.admin.listUsers({
        page,
        perPage: 1000,
      });
      if (error) throw error;
      authUsers.push(...data.users);
      if (data.users.length < 1000) break;
    }
    const profiles = await prisma.profile.findMany({
      where: { id: { in: authUsers.map(({ id }) => id) } },
      select: {
        id: true,
        displayName: true,
        status: true,
        authProvider: true,
        lastLoginAt: true,
        lastDevice: true,
        roles: { select: { role: { select: { key: true } } } },
      },
    });
    const byId = new Map(profiles.map((profile) => [profile.id, profile]));
    return NextResponse.json(
      authUsers.map((user) => presentAccount(user, byId.get(user.id))),
    );
  } catch (error) {
    return accountError(error);
  }
}

/**
 * Invites a Supabase Authentication user, then creates the matching Prisma
 * profile and RBAC assignment. The Auth user is removed if database sync fails.
 */
export async function POST(req: Request) {
  let createdAuthUserId: string | null = null;
  try {
    const auth = await requirePermission("user.manage");
    const input = parseAccountInput(await req.json());
    if (input.role === "admin" && !auth.roles.includes("superadmin")) {
      return NextResponse.json(
        { error: "เฉพาะ Superadmin เท่านั้นที่เพิ่ม Admin ได้" },
        { status: 403 },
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
    // Use the host serving this request so local ports and preview deployments
    // do not accidentally fall back to a stale Supabase Site URL.
    const redirectTo = `${new URL(req.url).origin}/auth/set-password`;
    // A supplied password creates an immediately usable account. Without one,
    // Supabase only generates the invite; PETTO delivers it through SMTP.
    let authUser;
    let authError;
    let actionLink: string | null = null;
    if (input.password) {
      const result = await supabase.auth.admin.createUser({
          email: input.email,
          password: input.password,
          email_confirm: true,
          user_metadata: { display_name: input.name },
        });
      authUser = result.data.user;
      authError = result.error;
    } else {
      const result = await supabase.auth.admin.generateLink({
          type: "invite",
          email: input.email,
          options: {
            data: { display_name: input.name },
            redirectTo,
          },
        });
      authUser = result.data.user;
      authError = result.error;
      actionLink = result.data.properties?.action_link ?? null;
    }
    if (authError || !authUser) {
      return NextResponse.json(
        { error: authError?.message ?? "สร้างบัญชีเชิญไม่สำเร็จ" },
        { status: authError?.status ?? 400 },
      );
    }
    createdAuthUserId = authUser.id;
    if (!input.password) {
      if (!actionLink) throw new Error("Supabase did not return an invite link");
      await sendAccountInvite({
        email: input.email,
        name: input.name,
        actionLink,
      });
    }
    const { data: updated, error: updateError } =
      await supabase.auth.admin.updateUserById(authUser.id, {
        app_metadata: { role: role.key, roles: [role.key] },
        ban_duration: input.status === "suspended" ? "876000h" : "none",
      });
    if (updateError || !updated.user) throw updateError;

    const audit = requestAudit(req);
    const profile = await prisma.$transaction(async (tx) => {
      const created = await tx.profile.upsert({
        where: { id: authUser.id },
        create: {
          id: authUser.id,
          email: input.email,
          displayName: input.name,
          status: input.status === "suspended" ? "SUSPENDED" : "ACTIVE",
          authProvider: "email",
        },
        update: {
          email: input.email,
          displayName: input.name,
          status: input.status === "suspended" ? "SUSPENDED" : "ACTIVE",
        },
      });
      await tx.userRole.create({
        data: { userId: created.id, roleId: role.id, grantedBy: auth.userId },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "account.create",
          entityType: "Profile",
          entityId: created.id,
          after: { email: input.email, name: input.name, role: role.key, status: input.status },
          ...audit,
        },
      });
      return created;
    });
    return NextResponse.json(
      presentAccount(updated.user, { ...profile, roles: [{ role }] }),
      { status: 201 },
    );
  } catch (error) {
    if (createdAuthUserId) {
      await createAdminClient().auth.admin.deleteUser(createdAuthUserId).catch(() => undefined);
    }
    return accountError(error);
  }
}

/**
 * Deletes selected accounts from Supabase Auth. Accounts with order history,
 * the current operator, and Superadmin accounts are intentionally preserved.
 */
export async function DELETE(req: Request) {
  try {
    const auth = await requirePermission("user.manage");
    const body = await req.json();
    const ids: string[] = Array.isArray(body.ids)
      ? [...new Set<string>(body.ids.map((id: unknown) => String(id)).filter(Boolean))].slice(0, 100)
      : [];
    if (!ids.length) {
      return NextResponse.json({ error: "ไม่ได้เลือกบัญชี" }, { status: 422 });
    }
    const targets = await prisma.profile.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        email: true,
        displayName: true,
        _count: { select: { orders: true, subscriptions: true } },
        roles: { select: { role: { select: { key: true } } } },
      },
    });
    const supabase = createAdminClient();
    const audit = requestAudit(req);
    const deleted: string[] = [];
    const failed: { id: string; error: string }[] = [];
    for (const target of targets) {
      const roleKeys = target.roles.map(({ role }) => role.key);
      if (target.id === auth.userId || roleKeys.includes("superadmin")) {
        failed.push({ id: target.id, error: "บัญชีนี้ได้รับการป้องกัน" });
        continue;
      }
      if (target._count.orders || target._count.subscriptions) {
        failed.push({ id: target.id, error: "บัญชีมีประวัติธุรกรรม กรุณาระงับแทนการลบ" });
        continue;
      }
      if (roleKeys.includes("admin") && !auth.roles.includes("superadmin")) {
        failed.push({ id: target.id, error: "เฉพาะ Superadmin เท่านั้นที่ลบ Admin ได้" });
        continue;
      }
      await supabase.auth.admin.updateUserById(target.id, {
        ban_duration: "876000h",
      });
      const { error } = await supabase.auth.admin.deleteUser(target.id);
      if (error) {
        failed.push({ id: target.id, error: error.message });
        continue;
      }
      deleted.push(target.id);
      await prisma.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "account.delete",
          entityType: "Profile",
          entityId: target.id,
          before: {
            email: target.email,
            name: target.displayName,
            roles: roleKeys,
          },
          ...audit,
        },
      });
    }
    return NextResponse.json(
      { ok: failed.length === 0, deleted, failed },
      { status: failed.length ? 207 : 200 },
    );
  } catch (error) {
    return accountError(error);
  }
}
