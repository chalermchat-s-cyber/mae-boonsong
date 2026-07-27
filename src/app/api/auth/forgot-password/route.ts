import { NextResponse } from "next/server";

import { sendAccountInvite } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";

const GENERIC_RESPONSE = {
  ok: true,
  message: "หากอีเมลนี้มีบัญชีอยู่ เราได้ส่งลิงก์ตั้งรหัสผ่านใหม่ให้แล้ว",
};

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const email =
    typeof body === "object" &&
    body !== null &&
    "email" in body &&
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return NextResponse.json({ error: "กรุณากรอกอีเมลให้ถูกต้อง" }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();
    const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
    const redirectTo = `${configuredOrigin || new URL(request.url).origin}/auth/set-password`;
    const { data, error } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo },
    });

    // Always return the same response for unknown accounts to prevent account
    // enumeration. Unexpected provider failures are logged server-side only.
    if (error || !data.properties?.action_link) {
      if (error && error.status !== 400 && error.status !== 404) {
        console.error("Password recovery link generation failed", {
          status: error.status,
          message: error.message,
        });
      }
      return NextResponse.json(GENERIC_RESPONSE);
    }

    const displayName =
      typeof data.user?.user_metadata?.display_name === "string"
        ? data.user.user_metadata.display_name
        : email;
    await sendAccountInvite({
      email,
      name: displayName,
      actionLink: data.properties.action_link,
      mode: "recovery",
    });
    return NextResponse.json(GENERIC_RESPONSE);
  } catch (error) {
    console.error("Password recovery email failed", error);
    return NextResponse.json(
      { error: "ยังไม่สามารถส่งอีเมลได้ กรุณาลองใหม่ภายหลัง" },
      { status: 503 },
    );
  }
}
