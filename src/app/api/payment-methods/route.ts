import { NextResponse } from "next/server";

import { parsePaymentSettings } from "@/lib/commerce-settings";
import { prisma } from "@/lib/prisma";

/**
 * Returns only complete, enabled payment methods that are safe to display on
 * the customer payment screen. Disabled or incomplete methods become null.
 */
export async function GET() {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: "payment_public" },
  });
  const { bankTransfer, promptpay } = parsePaymentSettings(setting?.value);
  return NextResponse.json({
    bankTransfer:
      bankTransfer.enabled &&
      bankTransfer.bank.trim() &&
      bankTransfer.accountNumber.trim() &&
      bankTransfer.accountName.trim()
      ? {
          bank: bankTransfer.bank,
          accountNumber: bankTransfer.accountNumber,
          accountName: bankTransfer.accountName,
        }
      : null,
    promptpay:
      promptpay.enabled && promptpay.id.trim() && promptpay.accountName.trim()
      ? {
          id: promptpay.id,
          accountName: promptpay.accountName,
          qrImage: promptpay.qrImage,
        }
      : null,
  });
}
