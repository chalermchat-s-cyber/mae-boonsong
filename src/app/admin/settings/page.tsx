"use client";

import * as React from "react";
import { Check, ImagePlus, Landmark, Loader2, QrCode } from "lucide-react";

import { PageHead } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { StoreConfiguration } from "@/lib/store-configuration";
import type { PaymentSettings, StorefrontSettings } from "../_data";

function Field({
  label,
  value,
  onChange,
  suffix,
  type = "text",
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  suffix?: string;
  type?: "text" | "email" | "tel" | "number";
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-stone">{label}</span>
      <div className="flex items-center gap-2">
        <Input
          type={type}
          min={type === "number" ? 0 : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        {suffix && <span className="shrink-0 text-sm text-stone">{suffix}</span>}
      </div>
    </label>
  );
}

/**
 * Keeps the original compact discount row while allowing the percentage to be
 * edited inline.
 */
function DiscountField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center justify-between rounded-md bg-bone px-3 py-2.5 text-sm">
      <span className="text-carbon">{label}</span>
      <span className="flex items-center gap-1 font-medium text-rust">
        ลด
        <Input
          type="number"
          min={0}
          max={90}
          value={value}
          aria-label={`${label} discount percentage`}
          onChange={(event) => onChange(event.target.value)}
          className="h-6 w-12 border-0 bg-transparent px-1 text-right text-rust shadow-none focus-visible:ring-1"
        />
        %
      </span>
    </label>
  );
}

function Card({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-lg border border-carbon/10 bg-paper p-5 ${className ?? ""}`}>
      <p className="eyebrow mb-4 text-stone">{title}</p>
      {children}
    </div>
  );
}

/**
 * Edits the store identity, shipping rules, and subscription discounts used by
 * both the storefront preview and the server-side checkout calculation.
 */
function StoreConfigurationCards() {
  const [config, setConfig] = React.useState<StoreConfiguration | null>(null);
  const [savingSection, setSavingSection] = React.useState<
    "store" | "shipping" | "subscription" | null
  >(null);
  const [message, setMessage] = React.useState<{
    section: "store" | "shipping" | "subscription" | "load";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    void fetch("/api/admin/settings/store")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data?.error || "โหลดตั้งค่าร้านไม่สำเร็จ");
        return data as StoreConfiguration;
      })
      .then(setConfig)
      .catch((error: unknown) =>
        setMessage({
          section: "load",
          text:
            error instanceof Error
              ? error.message
              : "โหลดตั้งค่าร้านไม่สำเร็จ",
        }),
      );
  }, []);

  const save = async (
    section: "store" | "shipping" | "subscription",
  ) => {
    if (!config) return;
    setSavingSection(section);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/settings/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section,
          value:
            section === "store"
              ? config.store
              : section === "shipping"
                ? config.shipping
                : config.subscriptionDiscounts,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "บันทึกตั้งค่าร้านไม่สำเร็จ");
      }
      setConfig(data as StoreConfiguration);
      setMessage({ section, text: "บันทึกแล้ว" });
    } catch (error) {
      setMessage({
        section,
        text:
          error instanceof Error
            ? error.message
            : "บันทึกตั้งค่าร้านไม่สำเร็จ",
      });
    } finally {
      setSavingSection(null);
    }
  };

  if (!config) {
    return (
      <>
        <Skeleton className="h-72 rounded-lg" />
        <Skeleton className="h-72 rounded-lg" />
        {message?.section === "load" && (
          <p role="alert" className="text-sm text-destructive lg:col-span-2">
            {message.text}
          </p>
        )}
      </>
    );
  }

  const setStore = (key: keyof StoreConfiguration["store"], value: string) =>
    setConfig((current) =>
      current
        ? { ...current, store: { ...current.store, [key]: value } }
        : current,
    );
  const setShipping = (
    key: keyof StoreConfiguration["shipping"],
    value: string | number,
  ) =>
    setConfig((current) =>
      current
        ? { ...current, shipping: { ...current.shipping, [key]: value } }
        : current,
    );

  return (
    <>
      <Card title="ข้อมูลร้าน">
        <div className="flex flex-col gap-4">
          <Field label="ชื่อร้าน" value={config.store.name} onChange={(value) => setStore("name", value)} />
          <Field label="อีเมลติดต่อ" type="email" value={config.store.email} onChange={(value) => setStore("email", value)} />
          <Field label="เบอร์โทร" type="tel" value={config.store.phone} onChange={(value) => setStore("phone", value)} />
          <div className="flex items-center justify-end gap-3">
            {message?.section === "store" && (
              <span className="text-xs text-stone">{message.text}</span>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => save("store")}
              disabled={savingSection !== null}
            >
              {savingSection === "store" && (
                <Loader2 className="animate-spin" aria-hidden />
              )}
              บันทึกข้อมูลร้าน
            </Button>
          </div>
        </div>
      </Card>

      <Card title="การจัดส่ง">
        <div className="flex flex-col gap-4">
          <Field label="ค่าส่งมาตรฐาน" type="number" value={config.shipping.fee} suffix="บาท" onChange={(value) => setShipping("fee", Math.max(0, Number(value) || 0))} />
          <Field label="ส่งฟรีเมื่อยอดเกิน" type="number" value={config.shipping.freeOver} suffix="บาท" onChange={(value) => setShipping("freeOver", Math.max(0, Number(value) || 0))} />
          <Field label="ระยะเวลาจัดส่ง" value={config.shipping.estimate} suffix="วัน" onChange={(value) => setShipping("estimate", value)} />
          <div className="flex items-center justify-end gap-3">
            {message?.section === "shipping" && (
              <span className="text-xs text-stone">{message.text}</span>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => save("shipping")}
              disabled={savingSection !== null}
            >
              {savingSection === "shipping" && (
                <Loader2 className="animate-spin" aria-hidden />
              )}
              บันทึกการจัดส่ง
            </Button>
          </div>
        </div>
      </Card>

      <Card title="ส่วนลดสมาชิกรายรอบ">
        <div className="flex flex-col gap-2">
          {(["4w", "6w", "8w"] as const).map((interval) => (
            <DiscountField
              key={interval}
              label={`ทุก ${interval.replace("w", "")} สัปดาห์`}
              value={Math.round(config.subscriptionDiscounts[interval] * 100)}
              onChange={(value) =>
                setConfig((current) =>
                  current
                    ? {
                        ...current,
                        subscriptionDiscounts: {
                          ...current.subscriptionDiscounts,
                          [interval]: Math.min(
                            0.9,
                            Math.max(0, (Number(value) || 0) / 100),
                          ),
                        },
                      }
                    : current,
                )
              }
            />
          ))}
          <div className="mt-2 flex items-center justify-end gap-3">
            {message?.section === "subscription" && (
              <span className="text-xs text-stone">{message.text}</span>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => save("subscription")}
              disabled={savingSection !== null}
            >
              {savingSection === "subscription" && (
                <Loader2 className="animate-spin" aria-hidden />
              )}
              บันทึกส่วนลด
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}

/**
 * การชำระเงินแบบ manual 2 ช่องทาง (โอนธนาคาร + PromptPay) — ไม่ต่อ payment
 * gateway ลูกค้าโอนเองแล้วแนบสลิป แอดมินแก้เลขบัญชี/พร้อมเพย์ได้ที่นี่
 * เก็บจริงผ่าน /api/admin/settings/payment
 */
/**
 * Manages the manual bank-transfer and PromptPay methods shown to customers.
 * Changes are persisted through the protected payment-settings API.
 */
function PaymentCard() {
  const [payment, setPayment] = React.useState<PaymentSettings | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");
  const [uploadingQr, setUploadingQr] = React.useState(false);
  const qrInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    void fetch("/api/admin/settings/payment")
      .then((res) => res.json())
      .then(setPayment);
  }, []);

  const setBank = <K extends keyof PaymentSettings["bankTransfer"]>(
    key: K,
    value: PaymentSettings["bankTransfer"][K],
  ) =>
    setPayment((p) =>
      p ? { ...p, bankTransfer: { ...p.bankTransfer, [key]: value } } : p,
    );

  const setPp = <K extends keyof PaymentSettings["promptpay"]>(
    key: K,
    value: PaymentSettings["promptpay"][K],
  ) =>
    setPayment((p) =>
      p ? { ...p, promptpay: { ...p.promptpay, [key]: value } } : p,
    );

  // QR ขึ้น media center ก่อน แล้วเก็บ URL ลง settings — กดบันทึกถึงจะ persist
  /** Uploads a PromptPay QR image and stores its returned media URL locally. */
  const uploadQr = async (file: File | undefined) => {
    if (!file) return;
    setUploadingQr(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/media", { method: "POST", body: form });
    const item = await res.json();
    setPp("qrImage", item.url ?? null);
    setUploadingQr(false);
  };

  /** Validates and persists the currently edited payment configuration. */
  const save = async () => {
    if (!payment) return;
    setSaving(true);
    setSaved(false);
    setSaveError("");
    const res = await fetch("/api/admin/settings/payment", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payment),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setSaveError(data?.error || "บันทึกช่องทางชำระเงินไม่สำเร็จ");
      return;
    }
    setPayment(data);
    setSaved(true);
  };

  if (!payment) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full rounded-md" />
        <Skeleton className="h-24 w-full rounded-md" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── โอนเงินผ่านธนาคาร ── */}
      <div className="rounded-md border border-carbon/10 bg-bone p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-carbon">
            <Landmark className="size-4 text-rust" aria-hidden />
            โอนเงินผ่านธนาคาร
          </p>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-stone">
            <Checkbox
              checked={payment.bankTransfer.enabled}
              onCheckedChange={(v) => setBank("enabled", v)}
            />
            เปิดใช้งาน
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pay-bank">ธนาคาร</Label>
            <Input
              id="pay-bank"
              value={payment.bankTransfer.bank}
              onChange={(e) => setBank("bank", e.target.value)}
              placeholder="เช่น กสิกรไทย (KBank)"
              disabled={!payment.bankTransfer.enabled}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-acc-no">เลขบัญชี</Label>
            <Input
              id="pay-acc-no"
              value={payment.bankTransfer.accountNumber}
              onChange={(e) => setBank("accountNumber", e.target.value)}
              placeholder="xxx-x-xxxxx-x"
              className="font-mono"
              disabled={!payment.bankTransfer.enabled}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="pay-acc-name">ชื่อบัญชี</Label>
            <Input
              id="pay-acc-name"
              value={payment.bankTransfer.accountName}
              onChange={(e) => setBank("accountName", e.target.value)}
              placeholder="ชื่อบัญชีผู้รับเงิน"
              disabled={!payment.bankTransfer.enabled}
            />
          </div>
        </div>
      </div>

      {/* ── PromptPay ── */}
      <div className="rounded-md border border-carbon/10 bg-bone p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-carbon">
            <QrCode className="size-4 text-rust" aria-hidden />
            PromptPay
          </p>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-stone">
            <Checkbox
              checked={payment.promptpay.enabled}
              onCheckedChange={(v) => setPp("enabled", v)}
            />
            เปิดใช้งาน
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pay-pp-id">หมายเลขพร้อมเพย์</Label>
            <Input
              id="pay-pp-id"
              value={payment.promptpay.id}
              onChange={(e) => setPp("id", e.target.value)}
              placeholder="เบอร์มือถือ หรือเลขผู้เสียภาษี"
              className="font-mono"
              disabled={!payment.promptpay.enabled}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-pp-name">ชื่อบัญชี</Label>
            <Input
              id="pay-pp-name"
              value={payment.promptpay.accountName}
              onChange={(e) => setPp("accountName", e.target.value)}
              placeholder="ชื่อบัญชีผู้รับเงิน"
              disabled={!payment.promptpay.enabled}
            />
          </div>
          {/* ภาพ QR — ลูกค้าเห็นภาพนี้ตอนเลือกจ่ายด้วย PromptPay */}
          <div className="space-y-1.5 sm:col-span-2">
            <Label>ภาพ QR PromptPay</Label>
            <input
              ref={qrInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void uploadQr(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {payment.promptpay.qrImage ? (
              <div className="flex items-center gap-3">
                <div className="size-24 shrink-0 overflow-hidden rounded-md border border-carbon/10 bg-paper">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={payment.promptpay.qrImage}
                    alt="PromptPay QR"
                    className="size-full object-contain"
                  />
                </div>
                <div className="space-y-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={uploadingQr || !payment.promptpay.enabled}
                    onClick={() => qrInputRef.current?.click()}
                  >
                    {uploadingQr ? "กำลังอัปโหลด…" : "เปลี่ยนภาพ"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-stone hover:text-destructive"
                    disabled={!payment.promptpay.enabled}
                    onClick={() => setPp("qrImage", null)}
                  >
                    เอาภาพออก
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingQr || !payment.promptpay.enabled}
                onClick={() => qrInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-carbon/20 bg-paper px-3 py-5 text-sm text-stone transition-colors hover:border-rust/40 hover:text-carbon disabled:opacity-50"
              >
                <ImagePlus className="size-4" aria-hidden />
                {uploadingQr ? "กำลังอัปโหลด…" : "อัปโหลดภาพ QR (เข้า media center)"}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        {saveError && (
          <span role="alert" className="text-xs text-destructive">
            {saveError}
          </span>
        )}
        {saved && !saving && (
          <span className="inline-flex items-center gap-1 text-xs text-stone">
            <Check className="size-3.5 text-rust" aria-hidden /> บันทึกแล้ว
          </span>
        )}
        <Button type="button" size="sm" onClick={save} disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
          บันทึกการชำระเงิน
        </Button>
      </div>
    </div>
  );
}

/**
 * เปิด/ปิด section เสริมของหน้า landing (เครื่องคำนวณอาหาร, เรื่องเรา) —
 * ลูกค้าบางเจ้าไม่อยากได้ก็ปิดจากตรงนี้ หน้าเว็บ + เมนู nav ซ่อนให้ทันที
 */
function StorefrontCard() {
  const [settings, setSettings] = React.useState<StorefrontSettings | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");

  React.useEffect(() => {
    void fetch("/api/admin/settings/storefront")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "โหลดการตั้งค่าหน้าร้านไม่สำเร็จ");
        }
        return data;
      })
      .then(setSettings);
  }, []);

  const toggle = (key: keyof StorefrontSettings, value: boolean) =>
    setSettings((s) => (s ? { ...s, [key]: value } : s));

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      const res = await fetch("/api/admin/settings/storefront", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "บันทึกการตั้งค่าหน้าร้านไม่สำเร็จ");
      }
      setSettings(data as StorefrontSettings);
      setSaved(true);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "บันทึกการตั้งค่าหน้าร้านไม่สำเร็จ",
      );
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <Skeleton className="h-28 w-full rounded-md" />;
  }

  const setAtelier = <K extends keyof StorefrontSettings["atelier"]>(
    key: K,
    value: StorefrontSettings["atelier"][K],
  ) =>
    setSettings((s) =>
      s ? { ...s, atelier: { ...s.atelier, [key]: value } } : s,
    );

  const SECTIONS: {
    key: "showFeedCalculator" | "showAtelier";
    th: string;
    desc: string;
  }[] = [
    {
      key: "showFeedCalculator",
      th: "เครื่องคำนวณอาหาร (Feed calc)",
      desc: "section คำนวณปริมาณอาหารตามน้ำหนัก/วัยของหมา",
    },
    {
      key: "showAtelier",
      th: "เรื่องเรา (Atelier)",
      desc: "section เล่าเรื่องครัวและแหล่งวัตถุดิบ",
    },
  ];

  return (
    <div className="space-y-3">
      <p className="text-xs text-stone">
        Hero และตารางสินค้าเป็นแกนของร้าน — ปิดไม่ได้ ส่วนด้านล่างเลือกเปิด/ปิดได้
        เมนูบน Navbar จะซ่อนตามอัตโนมัติ
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <label
            key={s.key}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-carbon/10 bg-bone px-3 py-2.5"
          >
            <span>
              <span className="block text-sm font-medium text-carbon">{s.th}</span>
              <span className="block text-xs text-stone">{s.desc}</span>
            </span>
            <Checkbox
              checked={settings[s.key]}
              onCheckedChange={(v) => toggle(s.key, v)}
            />
          </label>
        ))}
      </div>

      {/* ── เรื่องราวร้าน (Atelier) — แก้เนื้อหาที่โชว์หน้าเว็บ ── */}
      {settings.showAtelier && (
        <div className="space-y-3 rounded-md border border-carbon/10 bg-bone p-4">
          <p className="text-sm font-semibold text-carbon">
            เนื้อหา &quot;เรื่องของเรา&quot;
          </p>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="at-eyebrow">ป้ายหัวเรื่อง</Label>
              <Input
                id="at-eyebrow"
                value={settings.atelier.eyebrow}
                onChange={(e) => setAtelier("eyebrow", e.target.value)}
              />
            </div>
            <div className="space-y-1.5 lg:row-span-2">
              <Label htmlFor="at-headline">
                หัวเรื่องใหญ่ (ขึ้นบรรทัดใหม่ได้ — บรรทัดที่ 2 เป็นสีส้ม)
              </Label>
              <Textarea
                id="at-headline"
                rows={3}
                value={settings.atelier.headline}
                onChange={(e) => setAtelier("headline", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="at-intro">ย่อหน้าแนะนำ</Label>
              <Textarea
                id="at-intro"
                rows={3}
                value={settings.atelier.intro}
                onChange={(e) => setAtelier("intro", e.target.value)}
              />
            </div>
            {settings.atelier.paragraphs.map((p, i) => (
              <div key={i} className="space-y-1.5">
                <Label htmlFor={`at-p${i}`}>เนื้อเรื่องย่อหน้าที่ {i + 1}</Label>
                <Textarea
                  id={`at-p${i}`}
                  rows={3}
                  value={p}
                  onChange={(e) =>
                    setAtelier(
                      "paragraphs",
                      settings.atelier.paragraphs.map((x, xi) =>
                        xi === i ? e.target.value : x,
                      ) as StorefrontSettings["atelier"]["paragraphs"],
                    )
                  }
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {settings.atelier.stats.map((s, i) => (
              <div key={i} className="space-y-1.5">
                <Input
                  aria-label={`หัวข้อสถิติ ${i + 1}`}
                  value={s.k}
                  onChange={(e) =>
                    setAtelier(
                      "stats",
                      settings.atelier.stats.map((x, xi) =>
                        xi === i ? { ...x, k: e.target.value } : x,
                      ),
                    )
                  }
                  className="font-mono text-xs"
                />
                <Input
                  aria-label={`ค่าสถิติ ${i + 1}`}
                  value={s.v}
                  onChange={(e) =>
                    setAtelier(
                      "stats",
                      settings.atelier.stats.map((x, xi) =>
                        xi === i ? { ...x, v: e.target.value } : x,
                      ),
                    )
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        {saveError && (
          <span role="alert" className="text-xs text-destructive">
            {saveError}
          </span>
        )}
        {saved && !saving && (
          <span className="inline-flex items-center gap-1 text-xs text-stone">
            <Check className="size-3.5 text-rust" aria-hidden /> บันทึกแล้ว —
            เปิดหน้าร้านดูได้เลย
          </span>
        )}
        <Button type="button" size="sm" onClick={save} disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
          บันทึกหน้าร้าน
        </Button>
      </div>
    </div>
  );
}

export default function AdminSettings() {
  return (
    <>
      <PageHead eyebrow="Configuration" title="ตั้งค่าร้าน" />

      <div className="grid gap-4 lg:grid-cols-2">
        <StoreConfigurationCards />

        <Card title="การชำระเงิน (ไม่ผ่าน gateway)">
          <PaymentCard />
        </Card>

        <Card title="หน้าร้าน — เปิด/ปิด section" className="lg:col-span-2">
          <StorefrontCard />
        </Card>
      </div>
    </>
  );
}
