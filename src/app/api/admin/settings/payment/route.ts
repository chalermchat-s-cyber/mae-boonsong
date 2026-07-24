import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";
import type { PaymentSettings } from "@/app/admin/_data";

/** GET /api/admin/settings/payment — current manual payment channels. */
export async function GET() {
  return NextResponse.json(store().payment);
}

/**
 * PATCH /api/admin/settings/payment — update bank-transfer / PromptPay details.
 * Accepts a partial body and merges per channel. No payment gateway involved —
 * these are the manual channels shown to customers at checkout.
 */
export async function PATCH(req: Request) {
  const body = (await req.json()) as Partial<PaymentSettings>;
  const payment = store().payment;
  if (body.bankTransfer) {
    payment.bankTransfer = { ...payment.bankTransfer, ...body.bankTransfer };
  }
  if (body.promptpay) {
    payment.promptpay = { ...payment.promptpay, ...body.promptpay };
  }
  return NextResponse.json(payment);
}
