import type { PaymentSettings, Promo } from "@/app/admin/_data";

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  bankTransfer: { enabled: false, bank: "", accountNumber: "", accountName: "" },
  promptpay: { enabled: false, id: "", accountName: "", qrImage: null },
};

export function parsePaymentSettings(value: unknown): PaymentSettings {
  const input =
    value && typeof value === "object" ? (value as Partial<PaymentSettings>) : {};
  return {
    bankTransfer: {
      ...DEFAULT_PAYMENT_SETTINGS.bankTransfer,
      ...(input.bankTransfer ?? {}),
    },
    promptpay: {
      ...DEFAULT_PAYMENT_SETTINGS.promptpay,
      ...(input.promptpay ?? {}),
    },
  };
}

export function presentPromotion(promotion: {
  code: string;
  data: unknown;
  active: boolean;
  usageCount: number;
  usageLimit: number | null;
}): Promo {
  const data =
    promotion.data && typeof promotion.data === "object"
      ? (promotion.data as { type?: unknown; scope?: unknown; limit?: unknown })
      : {};
  return {
    code: promotion.code,
    type: typeof data.type === "string" ? data.type : "",
    scope: typeof data.scope === "string" ? data.scope : "",
    used: promotion.usageCount,
    limit:
      typeof data.limit === "string"
        ? data.limit
        : promotion.usageLimit === null
          ? "ไม่จำกัด"
          : `${promotion.usageLimit} สิทธิ์`,
    active: promotion.active,
  };
}

export function parseUsageLimit(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value !== "string") return null;
  const normalized = value.replace(/,/g, "");
  if (/ไม่จำกัด/i.test(normalized)) return null;
  const match = normalized.match(/\d+/);
  return match ? Number(match[0]) : null;
}
