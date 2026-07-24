import { NextResponse } from "next/server";

import { newId, store } from "@/lib/admin-store";
import { saveImage } from "@/lib/media-storage";
import type { OrderPaymentMethod } from "@/app/admin/_data";

type Params = { params: Promise<{ id: string }> };

/** Demo session — must match /api/profile. TODO(auth): real session. */
const SESSION_CUSTOMER_ID = "c-201";

/**
 * POST /api/profile/orders/:id/pay — the customer submits their payment:
 * multipart form with `method` ("bank" | "promptpay") and `slip` (image).
 * The slip lands in the media library, the order records method + slip URL and
 * appends a statusLog entry. Status stays "pending" until an admin verifies the
 * slip and approves (→ "paid") from the back office.
 */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const s = store();
  const user = s.customers.find((c) => c.id === SESSION_CUSTOMER_ID);
  const order = s.orders.find((o) => o.id === id);
  if (!user || !order || order.customer !== user.name) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (order.status !== "pending") {
    return NextResponse.json(
      { error: "order is not awaiting payment" },
      { status: 409 },
    );
  }

  const form = await req.formData();
  const method = form.get("method") as OrderPaymentMethod;
  if (method !== "bank" && method !== "promptpay") {
    return NextResponse.json({ error: "invalid method" }, { status: 400 });
  }
  const slip = form.get("slip");
  if (!(slip instanceof File) || slip.size === 0) {
    return NextResponse.json({ error: "slip image is required" }, { status: 400 });
  }

  const mediaId = newId("md");
  // Magic-byte validation inside saveImage — slip.type is client-controlled.
  const saved = await saveImage(mediaId, slip);
  if (!saved) {
    return NextResponse.json(
      { error: "images only (png / jpeg / webp / gif)" },
      { status: 415 },
    );
  }
  const url = saved.url;
  // The slip is evidence — keep it in the media library too.
  s.media.unshift({
    id: mediaId,
    name: `สลิป ${order.id} — ${slip.name}`,
    url,
    type: saved.mime,
    size: slip.size,
    source: "upload",
    by: user.name,
    uploadedAt: new Date().toISOString().slice(0, 10),
  });

  order.payment = { method, slipUrl: url };
  order.statusLog.push({
    status: "pending",
    at: new Date().toISOString(),
    by: user.name,
    note: `ลูกค้าแนบสลิป (${method === "promptpay" ? "PromptPay" : "โอนธนาคาร"}) — รอร้านตรวจสอบ`,
  });

  return NextResponse.json(order);
}
