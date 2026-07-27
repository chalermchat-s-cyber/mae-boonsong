"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setError(result.error || "ส่งอีเมลไม่สำเร็จ กรุณาลองใหม่");
        return;
      }
      setMessage(
        result.message ||
          "หากอีเมลนี้มีบัญชีอยู่ เราได้ส่งลิงก์ตั้งรหัสผ่านใหม่ให้แล้ว",
      );
    } catch {
      setError("เชื่อมต่อระบบไม่ได้ กรุณาลองใหม่");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-bone px-5 py-10 text-carbon">
      <section className="w-full max-w-sm">
        <Link
          href="/signin"
          className="mb-6 inline-flex items-center gap-2 text-sm text-stone transition-colors hover:text-carbon"
        >
          <ArrowLeft className="size-4" aria-hidden /> กลับหน้าเข้าสู่ระบบ
        </Link>

        <div className="rounded-lg border border-carbon/10 bg-paper p-6">
          <p className="eyebrow text-rust">PETTO Accounts</p>
          <h1 className="display mt-1 text-2xl tracking-tight">ลืมรหัสผ่าน</h1>
          <p className="mt-2 text-sm text-stone">
            กรอกอีเมลที่ใช้สมัคร เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้คุณ
          </p>

          {message ? (
            <div className="mt-5 flex flex-col gap-4">
              <CheckCircle2 className="size-9 text-rust" aria-hidden />
              <p role="status" className="text-sm text-stone">
                {message}
              </p>
              <p className="text-xs text-stone">
                กรุณาตรวจสอบกล่องจดหมายและโฟลเดอร์สแปม ลิงก์จะใช้งานได้ครั้งเดียว
              </p>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/signin">กลับหน้าเข้าสู่ระบบ</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="forgot-email">อีเมล</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  aria-invalid={Boolean(error)}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                />
              </div>
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="btn-tactile w-full" disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin" data-icon="inline-start" aria-hidden /> : null}
                {submitting ? "กำลังส่ง..." : "ส่งลิงก์ตั้งรหัสผ่านใหม่"}
              </Button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
