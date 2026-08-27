import { NextResponse } from "next/server";

import {
  customerError,
  parseCustomerInput,
  presentCustomer,
} from "@/lib/customer-api";
import { requirePermission } from "@/lib/auth/authorization";
import { sendAccountInvite } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestAudit } from "@/lib/taxonomy-api";

/** Lists customer-role profiles with batched order totals and Supabase Auth data. */
export async function GET() {
  try {
    await requirePermission("customer.read");
    const profiles = await prisma.profile.findMany({
      where: { roles: { some: { role: { key: "customer", active: true } } } },
      select: {
        id: true,
        email: true,
        displayName: true,
        subscriber: true,
        authProvider: true,
        lastLoginAt: true,
        lastDevice: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    const customerIds = profiles.map(({ id }) => id);
    const summaries = await prisma.order.groupBy({
      by: ["customerId"],
      where: { customerId: { in: customerIds } },
      _count: { _all: true },
      _sum: { total: true },
    });
    const summaryById = new Map(
      summaries.map((summary) => [
        summary.customerId,
        { count: summary._count._all, spent: summary._sum.total ?? 0 },
      ]),
    );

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
    const authById = new Map(authUsers.map((user) => [user.id, user]));
    return NextResponse.json(
      profiles.map((profile) =>
        presentCustomer(profile, authById.get(profile.id), summaryById.get(profile.id)),
      ),
    );
  } catch (error) {
    return customerError(error);
  }
}

/**
 * Creates a customer in Supabase Auth, sends a PETTO SMTP invitation, and then
 * creates the Profile and customer RBAC assignment in one database transaction.
 */
export async function POST(req: Request) {
  let createdAuthUserId: string | null = null;
  try {
    const auth = await requirePermission("customer.update");
    const input = parseCustomerInput(await req.json());
    const role = await prisma.role.findUnique({
      where: { key: "customer" },
      select: { id: true, key: true },
    });
    if (!role) {
      return NextResponse.json({ error: "ไม่พบบทบาท customer ใน RBAC" }, { status: 409 });
    }
    const supabase = createAdminClient();
    const redirectTo = `${new URL(req.url).origin}/auth/set-password`;
    const { data, error } = await supabase.auth.admin.generateLink({
      type: "invite",
      email: input.email,
      options: {
        data: { display_name: input.name },
        redirectTo,
      },
    });
    if (error || !data.user || !data.properties?.action_link) {
      return NextResponse.json(
        { error: error?.message ?? "สร้างบัญชีลูกค้าไม่สำเร็จ" },
        { status: error?.status ?? 400 },
      );
    }
    createdAuthUserId = data.user.id;
    await sendAccountInvite({
      email: input.email,
      name: input.name,
      actionLink: data.properties.action_link,
    });
    const { data: updated, error: updateError } =
      await supabase.auth.admin.updateUserById(data.user.id, {
        app_metadata: { role: role.key, roles: [role.key] },
      });
    if (updateError || !updated.user) throw updateError;

    const profile = await prisma.$transaction(async (tx) => {
      const created = await tx.profile.upsert({
        where: { id: data.user.id },
        create: {
          id: data.user.id,
          email: input.email,
          displayName: input.name,
          subscriber: input.subscriber,
          authProvider: "email",
        },
        update: {
          email: input.email,
          displayName: input.name,
          subscriber: input.subscriber,
        },
      });
      await tx.userRole.create({
        data: { userId: created.id, roleId: role.id, grantedBy: auth.userId },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "customer.create",
          entityType: "Profile",
          entityId: created.id,
          after: {
            email: input.email,
            name: input.name,
            subscriber: input.subscriber,
          },
          ...requestAudit(req),
        },
      });
      return created;
    });
    return NextResponse.json(presentCustomer(profile, updated.user), { status: 201 });
  } catch (error) {
    if (createdAuthUserId) {
      await createAdminClient().auth.admin.deleteUser(createdAuthUserId).catch(() => undefined);
    }
    return customerError(error);
  }
}

/** Hard-deletes customers without transaction history; protected rows are reported. */
export async function DELETE(req: Request) {
  try {
    const auth = await requirePermission("customer.update");
    const body = await req.json();
    const ids: string[] = Array.isArray(body.ids)
      ? [...new Set<string>(body.ids.map((id: unknown) => String(id)).filter(Boolean))].slice(0, 100)
      : [];
    if (!ids.length) {
      return NextResponse.json({ error: "ไม่ได้เลือกลูกค้า" }, { status: 422 });
    }
    const customers = await prisma.profile.findMany({
      where: {
        id: { in: ids },
        roles: { some: { role: { key: "customer" } } },
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        _count: { select: { orders: true } },
      },
    });
    const supabase = createAdminClient();
    const audit = requestAudit(req);
    const deleted: string[] = [];
    const failed: { id: string; error: string }[] = [];
    for (const customer of customers) {
      if (customer._count.orders > 0) {
        failed.push({
          id: customer.id,
          error: "ลูกค้ามีประวัติรายการสั่งซื้อ จึงไม่สามารถลบได้",
        });
        continue;
      }
      const { error } = await supabase.auth.admin.deleteUser(customer.id);
      if (error) {
        failed.push({ id: customer.id, error: error.message });
        continue;
      }
      deleted.push(customer.id);
      await prisma.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "customer.delete",
          entityType: "Profile",
          entityId: customer.id,
          before: { email: customer.email, name: customer.displayName },
          ...audit,
        },
      });
    }
    return NextResponse.json(
      { ok: failed.length === 0, deleted, failed },
      { status: failed.length ? 207 : 200 },
    );
  } catch (error) {
    return customerError(error);
  }
}
