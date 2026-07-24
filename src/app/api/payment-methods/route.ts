import { NextResponse } from "next/server";

import { parsePaymentSettings } from "@/lib/commerce-settings";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: "payment_public" },
  });
  const { bankTransfer, promptpay } = parsePaymentSettings(setting?.value);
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
