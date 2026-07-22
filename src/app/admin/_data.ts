// Admin mock data — UI-only (no backend yet). Orders and customers are sample
// records; products reuse the storefront catalogue from products-data.ts.

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export const ORDER_STATUS: Record<OrderStatus, { th: string; tone: string }> = {
  pending: { th: "รอชำระ", tone: "warning" },
  paid: { th: "ชำระแล้ว", tone: "info" },
  shipped: { th: "จัดส่งแล้ว", tone: "info" },
  delivered: { th: "สำเร็จ", tone: "success" },
  cancelled: { th: "ยกเลิก", tone: "muted" },
};

export type OrderLine = {
  /** Product display name + bag size, e.g. "เม็ดแกะไฮแลนด์ 3kg". */
  name: string;
  qty: number;
};

export type Order = {
  id: string;
  customer: string;
  date: string;
  items: number;
  total: number;
  status: OrderStatus;
  subscription: boolean;
  lines: OrderLine[];
};

export const ORDERS: Order[] = [
  { id: "PT-10428", customer: "ธนกร มั่นคงศิริ", date: "2026-07-22", items: 2, total: 1340, status: "pending", subscription: false, lines: [{ name: "เม็ดแกะไฮแลนด์ 3kg", qty: 1 }, { name: "ตับกวางอบแห้ง 1kg", qty: 1 }] },
  { id: "PT-10427", customer: "Napat Wong", date: "2026-07-22", items: 1, total: 960, status: "paid", subscription: true, lines: [{ name: "เม็ดแกะไฮแลนด์ 3kg", qty: 1 }] },
  { id: "PT-10426", customer: "พิมพ์ชนก ใจดี", date: "2026-07-21", items: 3, total: 2680, status: "shipped", subscription: true, lines: [{ name: "เม็ดแซลม่อนแม่น้ำ 3kg", qty: 2 }, { name: "ปลาทูทอดกรอบ 1kg", qty: 1 }] },
  { id: "PT-10425", customer: "Krit S.", date: "2026-07-21", items: 1, total: 380, status: "delivered", subscription: false, lines: [{ name: "เม็ดลูกหมาเนื้อหญ้า 1kg", qty: 1 }] },
  { id: "PT-10424", customer: "อาทิตย์ แสงทอง", date: "2026-07-20", items: 2, total: 1720, status: "delivered", subscription: false, lines: [{ name: "สตูเป็ดคอนฟี 1kg", qty: 2 }, { name: "เขากวางขบเคี้ยว M", qty: 1 }] },
  { id: "PT-10423", customer: "Mint P.", date: "2026-07-20", items: 4, total: 3240, status: "cancelled", subscription: false, lines: [{ name: "เม็ดหมาวัยอาวุโส 3kg", qty: 2 }, { name: "ตับกวางอบแห้ง 1kg", qty: 2 }] },
  { id: "PT-10422", customer: "วรินทร์ พงษ์ศักดิ์", date: "2026-07-19", items: 1, total: 2280, status: "delivered", subscription: true, lines: [{ name: "เม็ดแกะไฮแลนด์ 8kg", qty: 1 }] },
  { id: "PT-10421", customer: "Ploy K.", date: "2026-07-19", items: 2, total: 1340, status: "delivered", subscription: false, lines: [{ name: "เม็ดแซลม่อนแม่น้ำ 1kg", qty: 1 }, { name: "ปลาทูทอดกรอบ 1kg", qty: 1 }] },
];

export type LoginProvider = "google" | "facebook" | "line" | "email";

export const LOGIN_PROVIDER: Record<LoginProvider, { th: string; dot: string }> = {
  google: { th: "Google", dot: "bg-[#4285F4]" },
  facebook: { th: "Facebook", dot: "bg-[#1877F2]" },
  line: { th: "LINE", dot: "bg-[#06C755]" },
  email: { th: "อีเมล", dot: "bg-stone" },
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  orders: number;
  spent: number;
  subscriber: boolean;
  joined: string;
  /** OAuth/credential channel the account signs in with. */
  provider: LoginProvider;
  /** Last sign-in timestamp + device, mock strings. */
  lastLogin: string;
  lastDevice: string;
};

export const CUSTOMERS: Customer[] = [
  { id: "c-201", name: "ธนกร มั่นคงศิริ", email: "thanakorn@example.com", orders: 12, spent: 18400, subscriber: true, joined: "2025-11-02", provider: "google", lastLogin: "2026-07-22 09:14", lastDevice: "iPhone · Safari" },
  { id: "c-202", name: "Napat Wong", email: "napat.w@example.com", orders: 8, spent: 9600, subscriber: true, joined: "2026-01-14", provider: "line", lastLogin: "2026-07-21 22:40", lastDevice: "Android · Chrome" },
  { id: "c-203", name: "พิมพ์ชนก ใจดี", email: "pimchanok@example.com", orders: 15, spent: 24800, subscriber: true, joined: "2025-09-20", provider: "facebook", lastLogin: "2026-07-22 07:58", lastDevice: "iPad · Safari" },
  { id: "c-204", name: "Krit S.", email: "krit.s@example.com", orders: 3, spent: 2140, subscriber: false, joined: "2026-05-03", provider: "email", lastLogin: "2026-07-15 18:03", lastDevice: "Mac · Chrome" },
  { id: "c-205", name: "อาทิตย์ แสงทอง", email: "arthit@example.com", orders: 6, spent: 7320, subscriber: false, joined: "2026-03-11", provider: "google", lastLogin: "2026-07-19 12:26", lastDevice: "Windows · Edge" },
  { id: "c-206", name: "Mint P.", email: "mint.p@example.com", orders: 2, spent: 3240, subscriber: false, joined: "2026-06-18", provider: "line", lastLogin: "2026-07-20 20:11", lastDevice: "iPhone · LINE app" },
];

/* ── system accounts (staff + customer logins) ── */

export type UserRole = "owner" | "admin" | "staff" | "customer";
export type UserStatus = "active" | "suspended";

export const USER_ROLE: Record<UserRole, { th: string; tone: string }> = {
  owner: { th: "เจ้าของร้าน", tone: "warning" },
  admin: { th: "แอดมิน", tone: "info" },
  staff: { th: "พนักงาน", tone: "info" },
  customer: { th: "ลูกค้า", tone: "muted" },
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  provider: LoginProvider;
  lastLogin: string;
  lastDevice: string;
  joined: string;
};

export const USERS: AdminUser[] = [
  { id: "u-001", name: "Anon Suphatphon", email: "anon@petto.uplifttech.dev", role: "owner", status: "active", provider: "google", lastLogin: "2026-07-22 10:02", lastDevice: "Mac · Chrome", joined: "2025-08-01" },
  { id: "u-002", name: "Suphansa J.", email: "suphansa@petto.uplifttech.dev", role: "admin", status: "active", provider: "google", lastLogin: "2026-07-22 08:45", lastDevice: "Mac · Safari", joined: "2025-08-01" },
  { id: "u-003", name: "เบล คลังสินค้า", email: "warehouse@petto.uplifttech.dev", role: "staff", status: "active", provider: "email", lastLogin: "2026-07-21 17:30", lastDevice: "Windows · Chrome", joined: "2025-10-12" },
  { id: "u-004", name: "กิ๊ฟ แพ็คของ", email: "packing@petto.uplifttech.dev", role: "staff", status: "suspended", provider: "email", lastLogin: "2026-06-30 09:12", lastDevice: "Android · Chrome", joined: "2026-02-02" },
  { id: "u-101", name: "ธนกร มั่นคงศิริ", email: "thanakorn@example.com", role: "customer", status: "active", provider: "google", lastLogin: "2026-07-22 09:14", lastDevice: "iPhone · Safari", joined: "2025-11-02" },
  { id: "u-102", name: "Napat Wong", email: "napat.w@example.com", role: "customer", status: "active", provider: "line", lastLogin: "2026-07-21 22:40", lastDevice: "Android · Chrome", joined: "2026-01-14" },
  { id: "u-103", name: "พิมพ์ชนก ใจดี", email: "pimchanok@example.com", role: "customer", status: "active", provider: "facebook", lastLogin: "2026-07-22 07:58", lastDevice: "iPad · Safari", joined: "2025-09-20" },
  { id: "u-104", name: "Krit S.", email: "krit.s@example.com", role: "customer", status: "active", provider: "email", lastLogin: "2026-07-15 18:03", lastDevice: "Mac · Chrome", joined: "2026-05-03" },
  { id: "u-105", name: "อาทิตย์ แสงทอง", email: "arthit@example.com", role: "customer", status: "active", provider: "google", lastLogin: "2026-07-19 12:26", lastDevice: "Windows · Edge", joined: "2026-03-11" },
  { id: "u-106", name: "Mint P.", email: "mint.p@example.com", role: "customer", status: "suspended", provider: "line", lastLogin: "2026-07-20 20:11", lastDevice: "iPhone · LINE app", joined: "2026-06-18" },
];

export const DASHBOARD_STATS = {
  revenueMonth: 184200,
  ordersMonth: 128,
  activeSubscribers: 342,
  aov: 1439,
};

/** 7-day revenue sparkline (THB). */
export const REVENUE_7D = [21800, 18400, 26900, 24100, 30500, 28800, 33700];

export function thb(n: number): string {
  return n.toLocaleString("th-TH");
}
