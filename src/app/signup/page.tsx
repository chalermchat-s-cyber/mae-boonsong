"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);
    const { data, error: authError } = await createClient().auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name },
        emailRedirectTo: `${window.location.origin}/profile`,
      },
    });
    setSubmitting(false);
    if (authError) {
      setError(authError.message);
      return;
    }
    if (!data.session) {
      setMessage("สมัครสำเร็จ กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ");
      return;
    }
    router.replace("/profile");
    router.refresh();
  };

  return (
    <div className="grid min-h-[100dvh] place-items-center bg-bone px-5 py-10 text-carbon">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-stone transition-colors hover:text-carbon"
        >
          <ArrowLeft className="size-4" aria-hidden /> กลับหน้าร้าน
        </Link>

        <div className="rounded-lg border border-carbon/10 bg-paper p-6">
          <p className="eyebrow text-rust"></p>
          <h1 className="display mt-1 text-2xl tracking-tight">สมัครสมาชิก</h1>
          <p className="mt-1 text-sm text-stone">
            
          </p>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="su-name">ชื่อ</Label>
              <Input
                id="su-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ชื่อ-นามสกุล"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="su-email">อีเมล</Label>
              <Input
                id="su-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="su-password">รหัสผ่าน</Label>
              <Input
                id="su-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="อย่างน้อย 8 ตัวอักษร"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {message && <p className="text-sm text-rust">{message}</p>}
            <Button type="submit" className="btn-tactile w-full" disabled={submitting}>
              สมัครสมาชิก
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-stone">
            มีบัญชีอยู่แล้ว?{" "}
            <Link
              href="/signin"
              className="font-medium text-rust underline-offset-4 hover:underline"
            >
              เข้าสู่ระบบ
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
