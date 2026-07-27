"use client";

import * as React from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { createClient as createIsolatedClient } from "@supabase/supabase-js";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LinkState = "checking" | "ready" | "invalid" | "complete";

export default function SetPasswordPage() {
  const [state, setState] = React.useState<LinkState>("checking");
  const [password, setPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  // Invite and recovery links must not replace a session that happens to be
  // open in the same browser. This client keeps the one-time session in memory.
  const supabase = React.useMemo(
    () =>
      createIsolatedClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        },
      ),
    [],
  );

  React.useEffect(() => {
    async function initializePasswordSession() {
      const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const linkError = params.get("error_description");
      if (linkError) {
        setError(decodeURIComponent(linkError.replace(/\+/g, " ")));
        setState("invalid");
        return;
      }

      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");
      if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionError) {
          setError("ลิงก์ตั้งรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว");
          setState("invalid");
          return;
        }
        window.history.replaceState(null, "", window.location.pathname);
      }

      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setError("ไม่พบ session สำหรับตั้งรหัสผ่าน กรุณาขอลิงก์ใหม่");
        setState("invalid");
        return;
      }
      setState("ready");
    }

    void initializePasswordSession();
  }, [supabase]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 8 || password.length > 72) {
      setError("รหัสผ่านต้องมี 8–72 ตัวอักษร");
      return;
    }
    if (password !== confirmation) {
      setError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }
    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    setSaving(false);
    setState("complete");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f5f1] px-4 py-12 text-carbon">
      <section className="w-full max-w-md rounded-lg border border-carbon/10 bg-white p-7 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-rust">
          PETTO Accounts
        </p>

        {state === "checking" ? (
          <div className="grid min-h-48 place-items-center text-sm text-stone">
            <Loader2 className="size-5 animate-spin" aria-hidden />
            <span>กำลังตรวจสอบลิงก์ตั้งรหัสผ่าน...</span>
          </div>
        ) : state === "complete" ? (
          <div className="space-y-5 pt-5">
            <CheckCircle2 className="size-9 text-emerald-600" aria-hidden />
            <div>
              <h1 className="text-2xl font-semibold">ตั้งรหัสผ่านสำเร็จ</h1>
              <p className="mt-2 text-sm text-stone">
                บัญชีพร้อมใช้งานแล้ว กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่
              </p>
            </div>
            <Button className="w-full" onClick={() => window.location.assign("/signin")}>
              ไปหน้าเข้าสู่ระบบ
            </Button>
          </div>
        ) : state === "invalid" ? (
          <div className="space-y-5 pt-5">
            <h1 className="text-2xl font-semibold">เปิดลิงก์ตั้งรหัสผ่านไม่ได้</h1>
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => window.location.assign("/signin")}
            >
              กลับหน้าเข้าสู่ระบบ
            </Button>
          </div>
        ) : (
          <form className="space-y-5 pt-5" onSubmit={submit}>
            <div>
              <h1 className="text-2xl font-semibold">ตั้งรหัสผ่าน</h1>
              <p className="mt-2 text-sm text-stone">
                สร้างรหัสผ่านสำหรับเข้าใช้งานบัญชี PETTO
              </p>
            </div>
            {error ? (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="new-password">รหัสผ่านใหม่</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">ยืนยันรหัสผ่าน</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {saving ? "กำลังบันทึก..." : "ตั้งรหัสผ่าน"}
            </Button>
          </form>
        )}
      </section>
    </main>
  );
}
