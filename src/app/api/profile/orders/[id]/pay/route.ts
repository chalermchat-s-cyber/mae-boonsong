import { NextResponse } from "next/server";

import { parsePaymentSettings } from "@/lib/commerce-settings";
import { orderInclude, presentOrder } from "@/lib/order-presenter";
import { sniffImageBytes } from "@/lib/media-storage";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };
const BUCKET = "payment-slips";
const MAX_SLIP_SIZE = 5 * 1024 * 1024;

/**
 * Accepts a payment slip for one order owned by the signed-in customer.
 * The handler validates the selected payment method and image bytes, uploads
 * the slip to private storage, then records the payment and status history.
 */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const order = await prisma.order.findFirst({
    where: { orderNumber: id, customerId: userId },
    include: { payments: { where: { status: "SUBMITTED" } } },
  });
  if (!order) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (order.status !== "PENDING") {
    return NextResponse.json(
      { error: "order is not awaiting payment" },
      { status: 409 },
    );
  }
  if (order.payments.length > 0) {
    return NextResponse.json(
      { error: "payment is already awaiting review" },
      { status: 409 },
    );
  }

  const form = await req.formData();
  const rawMethod = String(form.get("method") ?? "");
  const method =
    rawMethod === "bank"
      ? "BANK"
      : rawMethod === "promptpay"
        ? "PROMPTPAY"
        : null;
  if (!method) {
    return NextResponse.json({ error: "invalid method" }, { status: 400 });
  }
  const paymentSetting = await prisma.storeSetting.findUnique({
    where: { key: "payment_public" },
  });
  const available = parsePaymentSettings(paymentSetting?.value);
  if (
    (method === "BANK" &&
      (!available.bankTransfer.enabled ||
        !available.bankTransfer.bank.trim() ||
        !available.bankTransfer.accountNumber.trim() ||
        !available.bankTransfer.accountName.trim())) ||
    (method === "PROMPTPAY" &&
      (!available.promptpay.enabled ||
        !available.promptpay.id.trim() ||
        !available.promptpay.accountName.trim()))
  ) {
    return NextResponse.json(
      { error: "วิธีชำระเงินนี้ไม่ได้เปิดใช้งาน" },
      { status: 409 },
    );
  }
  const slip = form.get("slip");
  if (!(slip instanceof File) || slip.size === 0) {
    return NextResponse.json({ error: "slip image is required" }, { status: 400 });
  }
  if (slip.size > MAX_SLIP_SIZE) {
    return NextResponse.json({ error: "slip must not exceed 5 MB" }, { status: 413 });
  }

  const bytes = Buffer.from(await slip.arrayBuffer());
  const kind = sniffImageBytes(bytes);
  if (!kind) {
    return NextResponse.json(
      { error: "images only (png / jpeg / webp / gif)" },
      { status: 415 },
    );
  }

  const admin = createAdminClient();
  const { error: bucketError } = await admin.storage.getBucket(BUCKET);
  if (bucketError) {
    const { error } = await admin.storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: MAX_SLIP_SIZE,
      allowedMimeTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
    });
    if (error && !error.message.toLowerCase().includes("already")) {
      return NextResponse.json({ error: "storage unavailable" }, { status: 503 });
    }
  }

  const path = `${userId}/${order.orderNumber}/${crypto.randomUUID()}.${kind.ext}`;
  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: kind.mime, upsert: false });
  if (uploadError) {
    console.error("payment slip upload failed", uploadError);
    return NextResponse.json({ error: "upload failed" }, { status: 502 });
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          orderId: order.id,
          method,
          amount: order.total,
          slipPath: path,
          originalName: slip.name.slice(0, 255),
          mimeType: kind.mime,
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: "PENDING",
          actorId: userId,
          actorName: String(claimsData.claims.email ?? "Customer"),
          note: `แนบสลิป ${rawMethod} · รอตรวจสอบ`,
        },
      });
      return tx.order.findUniqueOrThrow({
        where: { id: order.id },
        include: orderInclude,
      });
    });
    return NextResponse.json(presentOrder(updated));
  } catch (error) {
    await admin.storage.from(BUCKET).remove([path]);
    throw error;
  }
}
