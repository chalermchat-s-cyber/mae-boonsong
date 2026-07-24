import { NextResponse } from "next/server";

import { accountError } from "@/lib/account-api";
import { requirePermission } from "@/lib/auth/authorization";
import { sendAccountInvite } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestAudit } from "@/lib/taxonomy-api";

type Params = { params: Promise<{ id: string }> };

/**
 * Generates a fresh recovery link for an existing email account and delivers
 * it through PETTO SMTP. This never invokes Supabase's built-in email sender.
 */
export async function POST(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("user.manage");
    const { id } = await params;
    const profile = await prisma.profile.findUnique({
      where: { id },
      select: {
        email: true,
        displayName: true,
        authProvider: true,
        roles: { select: { role: { select: { key: true } } } },
      },
    });
    if (!profile?.email) {
      return NextResponse.json({ error: "ไม่พบบัญชีหรืออีเมล" }, { status: 404 });
    }
    const roleKeys = profile.roles.map(({ role }) => role.key);
    if (roleKeys.includes("superadmin")) {
      return NextResponse.json(
        { error: "ไม่สามารถส่งลิงก์เปลี่ยนรหัสผ่าน Superadmin จากหน้านี้ได้" },
        { status: 403 },
      );
    }
    if (roleKeys.includes("admin") && !auth.roles.includes("superadmin")) {
      return NextResponse.json(
        { error: "เฉพาะ Superadmin เท่านั้นที่ส่งลิงก์ให้ Admin ได้" },
        { status: 403 },
      );
    }

    const supabase = createAdminClient();
    const { data: authData, error: authError } =
      await supabase.auth.admin.getUserById(id);
    if (authError || !authData.user) {
      return NextResponse.json(
        { error: authError?.message ?? "ไม่พบบัญชี Authentication" },
        { status: authError?.status ?? 404 },
      );
    }
    const emailIdentity = authData.user.identities?.some(
      ({ provider }) => provider === "email",
    );
    if (!emailIdentity) {
      return NextResponse.json(
        { error: "บัญชีนี้เข้าสู่ระบบผ่าน Social provider และไม่มีรหัสผ่านอีเมล" },
        { status: 409 },
      );
    }

    const redirectTo = `${new URL(req.url).origin}/auth/set-password`;
    const { data, error } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email: profile.email,
      options: { redirectTo },
    });
    if (error || !data.properties?.action_link) {
      return NextResponse.json(
        { error: error?.message ?? "สร้างลิงก์ตั้งรหัสผ่านไม่สำเร็จ" },
        { status: error?.status ?? 400 },
      );
    }
    await sendAccountInvite({
      email: profile.email,
      name: profile.displayName || profile.email,
      actionLink: data.properties.action_link,
      mode: "recovery",
    });
    await prisma.adminAuditLog.create({
      data: {
        actorId: auth.userId,
        action: "account.invite.resend",
        entityType: "Profile",
        entityId: id,
        after: { email: profile.email, channel: "smtp" },
        ...requestAudit(req),
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return accountError(error);
  }
}
