"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Landmark,
  PackageCheck,
  Paperclip,
  QrCode,
  Repeat,
  XCircle,
} from "lucide-react";

import { StatusPill } from "@/components/admin/AdminShell";
import { ProviderIcon } from "@/components/marks/ProviderIcon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { FormDialog } from "@/components/ui/form-dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { SignOutLink } from "@/components/auth/SignOutLink";
import {
  LOGIN_PROVIDER,
  ORDER_STATUS,
  thb,
  type Customer,
  type Order,
  type OrderPaymentMethod,
} from "../admin/_data";

type Profile = { user: Customer; orders: Order[] };

type PaymentMethods = {
  bankTransfer: { bank: string; accountNumber: string; accountName: string } | null;
  promptpay: { id: string; accountName: string; qrImage: string | null } | null;
};

/**
 * Displays the signed-in customer's account and order history.
 * Pending orders can load the store's enabled payment methods and submit a
 * payment slip for administrative review.
 */
export default function ProfilePage() {
  const [profile, setProfile] = React.useState<Profile | null>(null);

  const refresh = React.useCallback(() => {
    void fetch("/api/profile")
      .then((res) => res.json())
      .then(setProfile);
  }, []);
  React.useEffect(() => {
    refresh();
  }, [refresh]);

  // pay dialog — เลือกวิธีตามที่ร้านตั้งไว้ + แนบสลิป
  const [paying, setPaying] = React.useState<Order | null>(null);
  const [methods, setMethods] = React.useState<PaymentMethods | null>(null);
  const [method, setMethod] = React.useState<OrderPaymentMethod | null>(null);
  const [slip, setSlip] = React.useState<File | null>(null);
  const [payError, setPayError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const slipInputRef = React.useRef<HTMLInputElement>(null);

  const [cancelling, setCancelling] = React.useState<Order | null>(null);
  const [cancellingSubmitting, setCancellingSubmitting] = React.useState(false);
  const [cancelError, setCancelError] = React.useState<string | null>(null);

  /** Opens the payment dialog and loads the currently enabled store methods. */
  const openPay = (o: Order) => {
    setPaying(o);
    setMethod(null);
    setSlip(null);
    setPayError(null);
    setMethods(null);
    void fetch("/api/payment-methods")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "โหลดวิธีชำระเงินไม่สำเร็จ");
        return data as PaymentMethods;
      })
      .then((m: PaymentMethods) => {
        setMethods(m);
        setMethod(m.promptpay ? "promptpay" : m.bankTransfer ? "bank" : null);
      })
      .catch((error: unknown) => {
        setMethods({ bankTransfer: null, promptpay: null });
        setPayError(
          error instanceof Error ? error.message : "โหลดวิธีชำระเงินไม่สำเร็จ",
        );
      });
  };

  // จัดส่งแล้ว → ลูกค้ากดยืนยันรับของ (ลง statusLog ฝั่ง server)
  const confirmReceived = async (o: Order) => {
    await fetch(`/api/profile/orders/${o.id}/confirm`, { method: "POST" });
    refresh();
  };

  const confirmCancel = async () => {
    if (!cancelling) return;
    setCancellingSubmitting(true);
    setCancelError(null);
    const res = await fetch(`/api/profile/orders/${cancelling.id}/cancel`, {
      method: "POST",
    });
    setCancellingSubmitting(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setCancelError(body?.error ?? "ยกเลิกคำสั่งซื้อไม่สำเร็จ");
      return;
    }
    setCancelling(null);
    refresh();
  };

  /** Submits the selected payment method and slip for the current order. */
  const submitPay = async () => {
    if (!paying) return;
    if (!method) {
      setPayError("กรุณาเลือกวิธีชำระเงิน");
      return;
    }
    if (!slip) {
      setPayError("กรุณาแนบรูปหลักฐานการชำระเงิน (สลิป)");
      return;
    }
    setSubmitting(true);
    const form = new FormData();
    form.append("method", method);
    form.append("slip", slip);
    const res = await fetch(`/api/profile/orders/${paying.id}/pay`, {
      method: "POST",
      body: form,
    });
    setSubmitting(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setPayError(body?.error ?? "ส่งหลักฐานการชำระเงินไม่สำเร็จ");
      return;
    }
    setPaying(null);
    refresh();
  };

  const user = profile?.user;

  return (
    <div className="min-h-[100dvh] bg-bone text-carbon">
      {/* ── header ── */}
      <header className="glass-bone sticky top-0 z-20 border-b-0">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-stone transition-colors hover:text-carbon"
          >
            <ArrowLeft className="size-4" aria-hidden /> กลับหน้าร้าน
          </Link>
          <span className="display text-lg tracking-tight">Mae Boonsong</span>
          <SignOutLink />
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-5 py-8">
        <div>
          <p className="eyebrow text-rust">My account</p>
          <h1 className="display mt-1 text-3xl tracking-tight">บัญชีของฉัน</h1>
        </div>

        {/* ── profile card ── */}
        <section className="rounded-lg border border-carbon/10 bg-paper p-5">
          {user ? (
            <div className="flex flex-wrap items-center gap-4">
              <div className="grid size-16 shrink-0 place-items-center rounded-full bg-rust/10 text-xl font-bold text-rust">
                {user.name.trim().charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {user.name}
                  {user.subscriber ? (
                    <StatusPill tone="warning">
                      <Repeat className="mr-1 size-3" aria-hidden /> สมาชิกรายรอบ
                    </StatusPill>
                  ) : (
                    <StatusPill tone="muted">ลูกค้าทั่วไป</StatusPill>
                  )}
                </p>
                <p className="mt-0.5 text-sm text-stone">{user.email}</p>
                <p className="mt-1 flex items-center gap-2 text-xs text-stone">
                  <ProviderIcon
                    provider={user.provider}
                    label={LOGIN_PROVIDER[user.provider].th}
                    className="size-6 [&_svg]:size-3.5"
                  />
                  เข้าสู่ระบบผ่าน {LOGIN_PROVIDER[user.provider].th} · สมัครเมื่อ{" "}
                  {user.joined}
                </p>
              </div>
              <div className="flex gap-6 text-center">
                <div>
                  <p className="display text-2xl">{user.orders}</p>
                  <p className="text-xs text-stone">รายการสั่งซื้อ</p>
                </div>
                <div>
                  <p className="display text-2xl">฿{thb(user.spent)}</p>
                  <p className="text-xs text-stone">ใช้จ่ายรวม</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>
          )}
        </section>

        {/* ── purchase history ── */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone">
            ประวัติการสั่งซื้อ
          </h2>
          {profile == null ? (
            <div className="space-y-2">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
          ) : profile.orders.length === 0 ? (
            <div className="rounded-lg border border-dashed border-carbon/15 bg-paper px-5 py-10 text-center text-sm text-stone">
              ยังไม่มีรายการสั่งซื้อ —{" "}
              <Link href="/#shop" className="text-rust underline-offset-4 hover:underline">
                เลือกซื้อสินค้า
              </Link>
            </div>
          ) : (
            profile.orders.map((o) => (
              <article
                key={o.id}
                className="rounded-lg border border-carbon/10 bg-paper p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-medium">{o.id}</span>
                    <span className="text-xs text-stone">{o.date}</span>
                    {o.subscription && (
                      <span className="inline-flex items-center gap-1 text-xs text-rust">
                        <Repeat className="size-3" aria-hidden /> รายรอบ
                      </span>
                    )}
                  </p>
                  <StatusPill tone={ORDER_STATUS[o.status].tone}>
                    {ORDER_STATUS[o.status].th}
                  </StatusPill>
                </div>
                <div className="mt-3 space-y-2">
                  {o.lines.map((l, i) => (
                    <div
                      key={`${l.name}-${i}`}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Avatar className="size-9 rounded-md border border-carbon/10 bg-bone">
                          <AvatarImage src={l.image} alt="" />
                          <AvatarFallback className="rounded-md bg-bone text-[10px]">
                            {l.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="truncate">{l.name}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-stone">
                        ×{l.qty}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-1 border-t border-carbon/[0.07] pt-2.5 text-sm">
                  {o.discount > 0 && (
                    <div className="flex items-center justify-between text-rust">
                      <span>
                        ส่วนลด
                        {o.promoCode ? (
                          <span className="ml-1.5 rounded-sm bg-rust/10 px-1.5 py-0.5 font-mono text-[11px]">
                            {o.promoCode}
                          </span>
                        ) : o.subscription ? (
                          <span className="ml-1.5 text-xs">(สมาชิกรายรอบ)</span>
                        ) : null}
                      </span>
                      <span className="tabular-nums">−฿{thb(o.discount)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-stone">{o.items} ชิ้น</span>
                    <span className="font-semibold tabular-nums">
                      ฿{thb(o.total)}
                    </span>
                  </div>
                </div>

                {o.status === "pending" && (
                  <div className="mt-3 space-y-2">
                    {o.payment.slipUrl && (
                      <p className="flex items-center gap-1.5 rounded-md bg-carbon/[0.04] px-3 py-2 text-xs text-stone">
                        <Paperclip className="size-3.5" aria-hidden />
                        แนบสลิปแล้ว — รอร้านตรวจสอบและยืนยันการชำระเงิน
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      {!o.payment.slipUrl && (
                        <Button
                          type="button"
                          size="sm"
                          className="btn-tactile min-w-0 flex-1 sm:flex-none"
                          onClick={() => openPay(o)}
                        >
                          ชำระเงิน ฿{thb(o.total)}
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="btn-tactile min-w-0 flex-1 sm:flex-none"
                        onClick={() => {
                          setCancelError(null);
                          setCancelling(o);
                        }}
                      >
                        <XCircle className="size-4 shrink-0" aria-hidden />
                        ยกเลิกคำสั่งซื้อ
                      </Button>
                    </div>
                  </div>
                )}

                {o.status === "shipped" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="btn-tactile mt-3 w-full sm:w-auto"
                    onClick={() => void confirmReceived(o)}
                  >
                    <PackageCheck className="size-4" aria-hidden />
                    ยืนยันรับสินค้าแล้ว
                  </Button>
                )}
              </article>
            ))
          )}
        </section>
      </main>

      {/* ── pay dialog ── */}
      <FormDialog
        open={paying != null}
        onOpenChange={(open) => {
          if (!open) setPaying(null);
        }}
        title={`ชำระเงิน ${paying?.id ?? ""}`}
        description={
          paying ? `ยอดที่ต้องชำระ ฿${thb(paying.total)}` : undefined
        }
        onSave={submitPay}
        saving={submitting}
        saveLabel="ส่งหลักฐานการชำระเงิน"
        scrollable
      >
        {methods == null ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full rounded-md" />
            <Skeleton className="h-14 w-full rounded-md" />
          </div>
        ) : (
          <div className="space-y-4">
            {!methods.promptpay && !methods.bankTransfer && (
              <div className="rounded-md border border-destructive/20 bg-destructive/5 p-4">
                <p className="text-sm font-medium text-destructive">
                  ร้านยังไม่ได้เปิดวิธีชำระเงิน
                </p>
                <p className="mt-1 text-xs text-stone">
                  กรุณาติดต่อร้าน หรือให้ผู้ดูแลเปิดใช้งานธนาคาร/PromptPay
                  ในหน้าตั้งค่าร้าน
                </p>
              </div>
            )}
            {/* วิธีชำระตามที่ร้านเปิดไว้ในตั้งค่า */}
            {(methods.promptpay || methods.bankTransfer) && (
            <div className="space-y-1.5">
              <Label>เลือกวิธีชำระเงิน</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {methods.promptpay && (
                  <button
                    type="button"
                    onClick={() => setMethod("promptpay")}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-sm transition-colors",
                      method === "promptpay"
                        ? "border-rust bg-rust/5 text-carbon"
                        : "border-carbon/15 bg-bone text-stone hover:border-carbon/30",
                    )}
                  >
                    <QrCode className="size-4 shrink-0 text-rust" aria-hidden />
                    PromptPay
                  </button>
                )}
                {methods.bankTransfer && (
                  <button
                    type="button"
                    onClick={() => setMethod("bank")}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-sm transition-colors",
                      method === "bank"
                        ? "border-rust bg-rust/5 text-carbon"
                        : "border-carbon/15 bg-bone text-stone hover:border-carbon/30",
                    )}
                  >
                    <Landmark className="size-4 shrink-0 text-rust" aria-hidden />
                    โอนผ่านธนาคาร
                  </button>
                )}
              </div>
            </div>
            )}

            {/* รายละเอียดตามวิธีที่เลือก */}
            {method === "promptpay" && methods.promptpay && (
              <div className="rounded-md border border-carbon/10 bg-bone p-4 text-center">
                {methods.promptpay.qrImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={methods.promptpay.qrImage}
                    alt="PromptPay QR"
                    className="mx-auto max-h-56 rounded-md border border-carbon/10 bg-paper object-contain"
                  />
                ) : (
                  <p className="text-sm text-stone">
                    (ร้านยังไม่ได้อัปโหลดภาพ QR — โอนด้วยหมายเลขด้านล่าง)
                  </p>
                )}
                <p className="mt-3 font-mono text-lg font-semibold tracking-wide text-carbon">
                  {methods.promptpay.id}
                </p>
                <p className="text-xs text-stone">{methods.promptpay.accountName}</p>
              </div>
            )}
            {method === "bank" && methods.bankTransfer && (
              <div className="space-y-1 rounded-md border border-carbon/10 bg-bone p-4 text-sm">
                <p className="text-stone">{methods.bankTransfer.bank}</p>
                <p className="font-mono text-lg font-semibold tracking-wide text-carbon">
                  {methods.bankTransfer.accountNumber}
                </p>
                <p className="text-xs text-stone">{methods.bankTransfer.accountName}</p>
              </div>
            )}

            {/* แนบสลิป */}
            {(methods.promptpay || methods.bankTransfer) && (
            <div className="space-y-1.5">
              <Label>หลักฐานการชำระเงิน (สลิป)</Label>
              <input
                ref={slipInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  setSlip(e.target.files?.[0] ?? null);
                  setPayError(null);
                }}
              />
              <button
                type="button"
                onClick={() => slipInputRef.current?.click()}
                className={cn(
                  "flex w-full items-center justify-center gap-2 rounded-md border border-dashed px-3 py-4 text-sm transition-colors",
                  slip
                    ? "border-rust/50 bg-rust/5 text-carbon"
                    : "border-carbon/20 bg-bone text-stone hover:border-carbon/40",
                )}
              >
                <Paperclip className="size-4" aria-hidden />
                {slip ? slip.name : "แตะเพื่อแนบรูปสลิป"}
              </button>
              {payError && <p className="text-xs text-destructive">{payError}</p>}
              <p className="text-xs text-stone">
                หลังส่งสลิป ร้านจะตรวจสอบและยืนยันการชำระเงินภายใน 24 ชม.
              </p>
            </div>
            )}
          </div>
        )}
      </FormDialog>

      <ConfirmDeleteDialog
        open={cancelling != null}
        onOpenChange={(open) => {
          if (!open) {
            setCancelling(null);
            setCancelError(null);
          }
        }}
        title="ยกเลิกคำสั่งซื้อ?"
        description={
          cancelError ??
          "คำสั่งซื้อจะถูกยกเลิกและสินค้าจะถูกคืนเข้าสต๊อก — การกระทำนี้ไม่สามารถยกเลิกได้"
        }
        itemName={cancelling?.id}
        confirmLabel="ยกเลิกคำสั่งซื้อ"
        loading={cancellingSubmitting}
        onConfirm={confirmCancel}
      />
    </div>
  );
}
