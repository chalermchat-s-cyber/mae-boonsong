import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

/**
 * GET /api/payment-methods — PUBLIC: the manual payment channels the shop has
 * enabled in ตั้งค่า, for the customer-facing checkout/pay dialog. Disabled
 * channels are omitted entirely.
 */
export async function GET() {
  const { bankTransfer, promptpay } = store().payment;
  return NextResponse.json({
    bankTransfer: bankTransfer.enabled
      ? {
          bank: bankTransfer.bank,
          accountNumber: bankTransfer.accountNumber,
          accountName: bankTransfer.accountName,
        }
      : null,
    promptpay: promptpay.enabled
      ? {
          id: promptpay.id,
          accountName: promptpay.accountName,
          qrImage: promptpay.qrImage,
        }
      : null,
  });
}
