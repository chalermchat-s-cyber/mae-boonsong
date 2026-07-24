import { NextResponse } from "next/server";

import type { PaymentSettings } from "@/app/admin/_data";
import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { parsePaymentSettings } from "@/lib/commerce-settings";
import { prisma } from "@/lib/prisma";

const KEY = "payment_public";

function authError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
}

export async function GET() {
  try {
    await requirePermission("settings.read");
    const setting = await prisma.storeSetting.findUnique({ where: { key: KEY } });
    return NextResponse.json(parsePaymentSettings(setting?.value));
  } catch (error) {
    return authError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    await requirePermission("settings.manage");
    const body = (await req.json()) as Partial<PaymentSettings>;
    const current = await prisma.storeSetting.findUnique({ where: { key: KEY } });
    const payment = parsePaymentSettings(current?.value);
    if (body.bankTransfer) {
      payment.bankTransfer = { ...payment.bankTransfer, ...body.bankTransfer };
    }
    if (body.promptpay) {
      payment.promptpay = { ...payment.promptpay, ...body.promptpay };
    }
    await prisma.storeSetting.upsert({
      where: { key: KEY },
      create: { key: KEY, value: payment },
      update: { value: payment },
    });
    return NextResponse.json(payment);
  } catch (error) {
    return authError(error);
  }
}
