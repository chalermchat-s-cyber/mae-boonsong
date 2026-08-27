import type { OrderStatus as DbOrderStatus } from "@/generated/prisma/client";

import type { OrderStatus as UiOrderStatus } from "@/app/admin/_data";

export const DB_TO_UI: Record<DbOrderStatus, UiOrderStatus> = {
  PENDING: "pending",
  PAID: "paid",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
};

export const UI_TO_DB: Record<UiOrderStatus, DbOrderStatus> = {
  pending: "PENDING",
  paid: "PAID",
  processing: "PROCESSING",
  shipped: "SHIPPED",
  delivered: "DELIVERED",
  cancelled: "CANCELLED",
};

/** Allowed admin status transitions keyed by the current database status. */
export const STATUS_TRANSITIONS: Record<DbOrderStatus, DbOrderStatus[]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function parseUiOrderStatus(value: unknown): UiOrderStatus | null {
  const key = String(value ?? "");
  return key in UI_TO_DB ? (key as UiOrderStatus) : null;
}

export function allowedUiTransitions(current: UiOrderStatus): UiOrderStatus[] {
  return STATUS_TRANSITIONS[UI_TO_DB[current]].map((status) => DB_TO_UI[status]);
}

export function canTransition(
  from: DbOrderStatus,
  to: DbOrderStatus,
): boolean {
  return from === to || STATUS_TRANSITIONS[from].includes(to);
}

/** Orders in these UI statuses can be cancelled from the admin table. */
export function canCancelOrder(status: UiOrderStatus): boolean {
  return STATUS_TRANSITIONS[UI_TO_DB[status]].includes("CANCELLED");
}

export function orderStatusErrorMessage(error: string): string {
  if (error === "invalid status") return "สถานะที่เลือกไม่ถูกต้อง";
  if (error === "not found") return "ไม่พบรายการสั่งซื้อนี้";
  if (error === "unauthorized") return "กรุณาเข้าสู่ระบบก่อน";
  if (error === "forbidden") return "บัญชีนี้ไม่มีสิทธิ์แก้ไขรายการสั่งซื้อ";
  if (error === "no orders selected") return "กรุณาเลือกรายการสั่งซื้อที่ต้องการลบ";
  if (error.startsWith("cannot change ")) {
    return "ไม่สามารถเปลี่ยนเป็นสถานะนี้ได้ กรุณาเลือกสถานะถัดไปตามลำดับ";
  }
  return error;
}
