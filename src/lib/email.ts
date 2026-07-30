import "server-only";

import nodemailer from "nodemailer";

function smtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM?.trim();
  const port = Number(process.env.SMTP_PORT ?? 465);
  if (!host || !user || !pass || !from || !Number.isInteger(port)) {
    throw new Error("SMTP is not configured");
  }
  return {
    host,
    port,
    secure: process.env.SMTP_SECURE?.toLowerCase() === "true",
    auth: { user, pass },
    from,
    fromName: process.env.SMTP_FROM_NAME?.trim() || "PETTO",
  };
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character]!,
  );
}

/**
 * Sends the Supabase-generated one-time invite link through PETTO's SMTP
 * account. The SMTP password and invite token never leave the server.
 */
export async function sendAccountInvite(input: {
  email: string;
  name: string;
  actionLink: string;
  mode?: "invite" | "recovery";
}) {
  const config = smtpConfig();
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
  });
  const safeName = escapeHtml(input.name);
  const safeLink = escapeHtml(input.actionLink);
  await transporter.sendMail({
    from: { name: config.fromName, address: config.from },
    to: input.email,
    subject:
      input.mode === "recovery"
        ? "ลิงก์ตั้งรหัสผ่านใหม่สำหรับ PETTO"
        : "เชิญเข้าใช้งานระบบ PETTO",
    text: [
      `สวัสดี ${input.name}`,
      "",
      input.mode === "recovery"
        ? "มีการขอลิงก์ตั้งรหัสผ่านใหม่สำหรับบัญชี PETTO ของคุณ"
        : "คุณได้รับเชิญให้เข้าใช้งานระบบ PETTO",
      `${
        input.mode === "recovery"
          ? "ตั้งรหัสผ่านใหม่"
          : "ตั้งรหัสผ่านและเปิดใช้งานบัญชี"
      }: ${input.actionLink}`,
      "",
      "หากคุณไม่ได้คาดว่าจะได้รับอีเมลนี้ สามารถละเว้นได้",
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#171512">
        <p style="letter-spacing:.18em;color:#b85f37">PETTO</p>
        <h1 style="font-size:24px">${
          input.mode === "recovery"
            ? "ตั้งรหัสผ่านใหม่"
            : "ตั้งรหัสผ่านเพื่อเข้าใช้งาน"
        }</h1>
        <p>สวัสดี ${safeName}</p>
        <p>${
          input.mode === "recovery"
            ? "มีการขอลิงก์ตั้งรหัสผ่านใหม่สำหรับบัญชี PETTO ของคุณ"
            : "คุณได้รับเชิญให้เข้าใช้งานระบบ PETTO"
        } กดปุ่มด้านล่างเพื่อตั้งรหัสผ่านใหม่</p>
        <p style="margin:28px 0">
          <a href="${safeLink}" style="background:#171512;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">
            ${input.mode === "recovery" ? "ตั้งรหัสผ่านใหม่" : "ตั้งรหัสผ่าน"}
          </a>
        </p>
        <p style="font-size:12px;color:#777">หากคุณไม่ได้คาดว่าจะได้รับอีเมลนี้ สามารถละเว้นได้</p>
      </div>
    `,
  });
}
