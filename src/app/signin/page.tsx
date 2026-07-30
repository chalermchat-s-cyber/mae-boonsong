"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { ProviderIcon } from "@/components/marks/ProviderIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LOGIN_PROVIDER, type LoginProvider } from "../admin/_data";
import { createClient } from "@/lib/supabase/client";

const SOCIAL: LoginProvider[] = ["google", "facebook", "line"];

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const { data, error: authError } =
      await createClient().auth.signInWithPassword({
        email,
        password,
      });
    setSubmitting(false);
    if (authError) {
      setError(authError.message);
      return;
    }
    const metadata = data.user.app_metadata as
      | { role?: string; roles?: string[] }
      | undefined;
    const roles = new Set([metadata?.role, ...(metadata?.roles ?? [])]);
    const adminRoles = new Set([
      "superadmin",
      "admin",
      "warehouse",
      "customer-support",
      "content-manager",
      "staff",
    ]);
    router.replace(
      [...roles].some((role) => role && adminRoles.has(role))
        ? "/admin"
        : "/",
    );
    router.refresh();
  };

  const signInSocial = async (provider: LoginProvider) => {
    if (provider === "line" || provider === "email") {
      setError("LINE Login ต้องตั้งค่า Custom OAuth provider เพิ่มใน Supabase");
      return;
    }
    const { error: authError } = await createClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/admin` },
    });
    if (authError) setError(authError.message);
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
          <p className="eyebrow text-rust">Welcome back</p>
          <h1 className="display mt-1 text-2xl tracking-tight">เข้าสู่ระบบ</h1>
          <p className="mt-1 text-sm text-stone">
            เข้าบัญชี PETTO เพื่อดูออเดอร์และรอบจัดส่งของคุณ
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2">
            {SOCIAL.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void signInSocial(p)}
                title={`เข้าสู่ระบบด้วย ${LOGIN_PROVIDER[p].th}`}
                className="btn-tactile flex items-center justify-center rounded-md border border-carbon/15 bg-bone py-2.5 transition-colors hover:border-rust/40"
              >
                <ProviderIcon
                  provider={p}
                  label={LOGIN_PROVIDER[p].th}
                  className="size-6 border-0 bg-transparent [&_svg]:size-5"
                />
              </button>
            ))}
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-stone">
            <span className="h-px flex-1 bg-carbon/10" aria-hidden />
            หรือใช้อีเมล
            <span className="h-px flex-1 bg-carbon/10" aria-hidden />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="si-email">อีเมล</Label>
              <Input
                id="si-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="si-password">รหัสผ่าน</Label>
              <Input
                id="si-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="btn-tactile w-full" disabled={submitting}>
              เข้าสู่ระบบ
            </Button>
          </form>

          <p className="mt-3 text-center text-sm">
            <Link
              href="/forgot-password"
              className="font-medium text-rust underline-offset-4 hover:underline"
            >
              ลืมรหัสผ่าน?
            </Link>
          </p>

          <p className="mt-5 text-center text-sm text-stone">
            ยังไม่มีบัญชี?{" "}
            <Link
              href="/signup"
              className="font-medium text-rust underline-offset-4 hover:underline"
            >
              สมัครสมาชิก
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
