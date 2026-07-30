import { NextResponse } from "next/server";

import {
  customerError,
  parseCustomerInput,
  presentCustomer,
} from "@/lib/customer-api";
import { requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestAudit } from "@/lib/taxonomy-api";

type Params = { params: Promise<{ id: string }> };

/** Updates customer identity fields in Auth and customer data in Prisma. */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("customer.update");
    const { id } = await params;
    const input = parseCustomerInput(await req.json());
    const customer = await prisma.profile.findFirst({
      where: {
        id,
        roles: { some: { role: { key: "customer", active: true } } },
      },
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
    });
    if (!customer) {
      return NextResponse.json({ error: "ไม่พบลูกค้า" }, { status: 404 });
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
        user_metadata: {
          ...existing.user.user_metadata,
          display_name: input.name,
        },
      });
    if (updateError || !updated.user) {
      return NextResponse.json(
        { error: updateError?.message ?? "แก้ไขบัญชีลูกค้าไม่สำเร็จ" },
        { status: updateError?.status ?? 400 },
      );
    }
    const changed = await prisma.$transaction(async (tx) => {
      const profile = await tx.profile.update({
        where: { id },
        data: {
          email: input.email,
          displayName: input.name,
          subscriber: input.subscriber,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "customer.update",
          entityType: "Profile",
          entityId: id,
          before: {
            email: customer.email,
            name: customer.displayName,
            subscriber: customer.subscriber,
          },
          after: {
            email: input.email,
            name: input.name,
            subscriber: input.subscriber,
          },
          ...requestAudit(req),
        },
      });
      return profile;
    });
    const summary = await prisma.order.aggregate({
      where: { customerId: id },
      _count: { _all: true },
      _sum: { total: true },
    });
    return NextResponse.json(
      presentCustomer(changed, updated.user, {
        count: summary._count._all,
        spent: summary._sum.total ?? 0,
      }),
    );
  } catch (error) {
    return customerError(error);
  }
}

/** Deletes one customer through the guarded bulk deletion implementation. */
export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  const forwarded = new Request(new URL("/api/admin/customers", req.url), {
    method: "DELETE",
    headers: req.headers,
    body: JSON.stringify({ ids: [id] }),
  });
  const { DELETE: deleteMany } = await import("../route");
  return deleteMany(forwarded);
}
