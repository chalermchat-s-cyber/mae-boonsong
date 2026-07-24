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
  /** Product photo shown as the line's avatar in the orders table/modal. */
  image: string;
};

/** บันทึกทุกครั้งที่สถานะเปลี่ยน — เรื่องเงินต้อง audit ได้ว่าใครกดอะไรเมื่อไหร่ */
export type OrderStatusLogEntry = {
  status: OrderStatus;
  at: string; // ISO datetime
  by: string;
  note?: string;
};

export type OrderPaymentMethod = "bank" | "promptpay";

export type OrderPayment = {
  /** null = ลูกค้ายังไม่เลือกวิธีชำระ */
  method: OrderPaymentMethod | null;
  /** URL สลิปที่ลูกค้าแนบ (null = ยังไม่แนบ) */
  slipUrl: string | null;
};

/** ข้อมูลจัดส่งที่ลูกค้ากรอกตอน checkout */
export type OrderDelivery = {
  name: string;
  phone: string;
  address: string;
  note?: string;
};

export type Order = {
  id: string;
  customer: string;
  date: string;
  items: number;
  /** ยอดรวมสินค้าก่อนหักส่วนลด */
  subtotal: number;
  /** ส่วนลดรวม (บาท) — โค้ดโปรโม และ/หรือ ส่วนลดรายรอบ */
  discount: number;
  /** โค้ดที่ใช้ (null = ไม่ได้ใช้โค้ด; ส่วนลดรายรอบไม่มีโค้ด) */
  promoCode: string | null;
  /** ค่าจัดส่ง (0 = ส่งฟรี) */
  shipping: number;
  /** ยอดสุทธิ = subtotal − discount + shipping */
  total: number;
  status: OrderStatus;
  subscription: boolean;
  lines: OrderLine[];
  payment: OrderPayment;
  statusLog: OrderStatusLogEntry[];
  /** มีเฉพาะออเดอร์ที่สั่งผ่านหน้าเว็บ — seed เก่าไม่มี */
  delivery?: OrderDelivery;
};

export const ORDERS: Order[] = [
  {
    id: "PT-10428", customer: "ธนกร มั่นคงศิริ", date: "2026-07-22", items: 2,
    subtotal: 1500, discount: 160, promoCode: "PETTO150", shipping: 0, total: 1340,
    status: "pending", subscription: false,
    lines: [{ name: "เม็ดแกะไฮแลนด์ 3kg", qty: 1, image: "/img/products/highland-lamb-kibble.png" }, { name: "ตับกวางอบแห้ง 1kg", qty: 1, image: "/img/products/venison-liver-treats.png" }],
    payment: { method: null, slipUrl: null },
    statusLog: [
      { status: "pending", at: "2026-07-22T09:02:00+07:00", by: "ระบบ", note: "สร้างออเดอร์ · ใช้โค้ด PETTO150" },
    ],
  },
  {
    id: "PT-10427", customer: "Napat Wong", date: "2026-07-22", items: 1,
    subtotal: 1080, discount: 120, promoCode: null, shipping: 0, total: 960,
    status: "paid", subscription: true,
    lines: [{ name: "เม็ดแกะไฮแลนด์ 3kg", qty: 1, image: "/img/products/highland-lamb-kibble.png" }],
    payment: { method: "promptpay", slipUrl: null },
    statusLog: [
      { status: "pending", at: "2026-07-22T07:41:00+07:00", by: "ระบบ", note: "สร้างออเดอร์รายรอบ (ลด 12%)" },
      { status: "paid", at: "2026-07-22T08:15:00+07:00", by: "Suphansa J.", note: "ตรวจสลิป PromptPay แล้ว — อนุมัติ" },
    ],
  },
  {
    id: "PT-10426", customer: "พิมพ์ชนก ใจดี", date: "2026-07-21", items: 3,
    subtotal: 3000, discount: 320, promoCode: null, shipping: 0, total: 2680,
    status: "shipped", subscription: true,
    lines: [{ name: "เม็ดแซลม่อนแม่น้ำ 3kg", qty: 2, image: "/img/products/river-salmon-kibble.png" }, { name: "ปลาทูทอดกรอบ 1kg", qty: 1, image: "/img/products/ocean-mackerel-bites.png" }],
    payment: { method: "promptpay", slipUrl: null },
    statusLog: [
      { status: "pending", at: "2026-07-21T10:12:00+07:00", by: "ระบบ", note: "สร้างออเดอร์รายรอบ (ลด 12%)" },
      { status: "paid", at: "2026-07-21T11:03:00+07:00", by: "Suphansa J.", note: "ตรวจสลิปแล้ว — อนุมัติ" },
      { status: "shipped", at: "2026-07-22T09:30:00+07:00", by: "กิ๊ฟ แพ็คของ", note: "Kerry · TH01234567" },
    ],
  },
  {
    id: "PT-10425", customer: "Krit S.", date: "2026-07-21", items: 1,
    subtotal: 380, discount: 0, promoCode: null, shipping: 0, total: 380,
    status: "delivered", subscription: false,
    lines: [{ name: "เม็ดลูกหมาเนื้อหญ้า 1kg", qty: 1, image: "/img/products/puppy-grass-fed-kibble.png" }],
    payment: { method: "bank", slipUrl: null },
    statusLog: [
      { status: "pending", at: "2026-07-21T08:20:00+07:00", by: "ระบบ", note: "สร้างออเดอร์" },
      { status: "paid", at: "2026-07-21T09:12:00+07:00", by: "Suphansa J.", note: "ตรวจยอดโอนแล้ว — อนุมัติ" },
      { status: "shipped", at: "2026-07-21T14:05:00+07:00", by: "กิ๊ฟ แพ็คของ" },
      { status: "delivered", at: "2026-07-22T11:40:00+07:00", by: "ระบบ", note: "ลูกค้ายืนยันรับสินค้า" },
    ],
  },
  {
    id: "PT-10424", customer: "อาทิตย์ แสงทอง", date: "2026-07-20", items: 2,
    subtotal: 1720, discount: 0, promoCode: null, shipping: 0, total: 1720,
    status: "delivered", subscription: false,
    lines: [{ name: "สตูเป็ดคอนฟี 1kg", qty: 2, image: "/img/products/duck-confit-stew.png" }, { name: "เขากวางขบเคี้ยว M", qty: 1, image: "/img/products/antler-chew-medium.png" }],
    payment: { method: "bank", slipUrl: null },
    statusLog: [
      { status: "pending", at: "2026-07-20T13:10:00+07:00", by: "ระบบ", note: "สร้างออเดอร์" },
      { status: "paid", at: "2026-07-20T15:44:00+07:00", by: "Suphansa J." },
      { status: "shipped", at: "2026-07-21T10:00:00+07:00", by: "กิ๊ฟ แพ็คของ" },
      { status: "delivered", at: "2026-07-22T09:05:00+07:00", by: "ระบบ" },
    ],
  },
  {
    id: "PT-10423", customer: "Mint P.", date: "2026-07-20", items: 4,
    subtotal: 3600, discount: 360, promoCode: "WELCOME12", shipping: 0, total: 3240,
    status: "cancelled", subscription: false,
    lines: [{ name: "เม็ดหมาวัยอาวุโส 3kg", qty: 2, image: "/img/products/senior-joint-kibble.png" }, { name: "ตับกวางอบแห้ง 1kg", qty: 2, image: "/img/products/venison-liver-treats.png" }],
    payment: { method: null, slipUrl: null },
    statusLog: [
      { status: "pending", at: "2026-07-20T18:22:00+07:00", by: "ระบบ", note: "สร้างออเดอร์ · ใช้โค้ด WELCOME12" },
      { status: "cancelled", at: "2026-07-21T09:00:00+07:00", by: "ระบบ", note: "เกินกำหนดชำระ 12 ชม. — ยกเลิกอัตโนมัติ" },
    ],
  },
  {
    id: "PT-10422", customer: "วรินทร์ พงษ์ศักดิ์", date: "2026-07-19", items: 1,
    subtotal: 2280, discount: 0, promoCode: null, shipping: 0, total: 2280,
    status: "delivered", subscription: true,
    lines: [{ name: "เม็ดแกะไฮแลนด์ 8kg", qty: 1, image: "/img/products/highland-lamb-kibble.png" }],
    payment: { method: "promptpay", slipUrl: null },
    statusLog: [
      { status: "pending", at: "2026-07-19T09:15:00+07:00", by: "ระบบ", note: "รอบจัดส่งรายรอบ (ตัดรอบอัตโนมัติ)" },
      { status: "paid", at: "2026-07-19T10:02:00+07:00", by: "Suphansa J." },
      { status: "shipped", at: "2026-07-19T15:30:00+07:00", by: "กิ๊ฟ แพ็คของ" },
      { status: "delivered", at: "2026-07-20T13:18:00+07:00", by: "ระบบ" },
    ],
  },
  {
    id: "PT-10421", customer: "Ploy K.", date: "2026-07-19", items: 2,
    subtotal: 1340, discount: 0, promoCode: null, shipping: 0, total: 1340,
    status: "delivered", subscription: false,
    lines: [{ name: "เม็ดแซลม่อนแม่น้ำ 1kg", qty: 1, image: "/img/products/river-salmon-kibble.png" }, { name: "ปลาทูทอดกรอบ 1kg", qty: 1, image: "/img/products/ocean-mackerel-bites.png" }],
    payment: { method: "bank", slipUrl: null },
    statusLog: [
      { status: "pending", at: "2026-07-19T11:00:00+07:00", by: "ระบบ", note: "สร้างออเดอร์" },
      { status: "paid", at: "2026-07-19T12:26:00+07:00", by: "Suphansa J." },
      { status: "shipped", at: "2026-07-19T16:00:00+07:00", by: "กิ๊ฟ แพ็คของ" },
      { status: "delivered", at: "2026-07-20T10:45:00+07:00", by: "ระบบ" },
    ],
  },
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

/* ── payment settings ──
 * ร้านรับเงิน 2 ช่องทางแบบ manual (ไม่ต่อ payment gateway): โอนธนาคาร + PromptPay.
 * แอดมินแก้เลขบัญชี/ข้อมูลพร้อมเพย์ได้จากหน้า ตั้งค่า → เก็บผ่าน /api/admin/settings/payment */

export type PaymentSettings = {
  bankTransfer: {
    enabled: boolean;
    bank: string;
    accountNumber: string;
    accountName: string;
  };
  promptpay: {
    enabled: boolean;
    /** เบอร์มือถือหรือเลขประจำตัวผู้เสียภาษีที่ผูกพร้อมเพย์ */
    id: string;
    accountName: string;
    /** URL ภาพ QR ที่อัปโหลดผ่าน media center (null = ยังไม่อัปโหลด) */
    qrImage: string | null;
  };
};

export const PAYMENT_SETTINGS: PaymentSettings = {
  bankTransfer: {
    enabled: true,
    bank: "กสิกรไทย (KBank)",
    accountNumber: "123-4-56789-0",
    accountName: "บจก. เพ็ตโต้",
  },
  promptpay: {
    enabled: true,
    id: "093-130-4223",
    accountName: "บจก. เพ็ตโต้",
    qrImage: null,
  },
};

/* ── storefront settings ──
 * เปิด/ปิด section ของหน้า landing ที่ไม่ใช่แกนของร้าน (เช่น เครื่องคำนวณอาหาร,
 * เรื่องเรา) — ลูกค้าบางเจ้าไม่อยากได้ ก็ปิดจากหน้า ตั้งค่า ได้เลย
 * Hero กับตารางสินค้าเป็นแกนของร้าน ปิดไม่ได้ */

export type AtelierContent = {
  /** ป้ายเล็กเหนือหัวเรื่อง เช่น "The atelier · เรื่องของเรา" */
  eyebrow: string;
  /** หัวเรื่องใหญ่ — ขึ้นบรรทัดใหม่ด้วย \n (บรรทัดที่ 2 เป็นสี rust ตามดีไซน์) */
  headline: string;
  /** ย่อหน้าแนะนำใต้หัวเรื่อง */
  intro: string;
  /** เนื้อเรื่อง 2 ย่อหน้าฝั่งขวา */
  paragraphs: [string, string];
  /** ตัวเลข 3 ช่องท้าย section */
  stats: { k: string; v: string }[];
};

export type StorefrontSettings = {
  showFeedCalculator: boolean;
  showAtelier: boolean;
  atelier: AtelierContent;
};

export const STOREFRONT_SETTINGS: StorefrontSettings = {
  showFeedCalculator: true,
  showAtelier: true,
  atelier: {
    eyebrow: "The atelier · เรื่องของเรา",
    headline: "One room,\none big window,\ntwelve sacks.",
    intro:
      "PETTO ก่อตั้งปี 2024 ในเช่าทาวน์เฮ้าส์เก่าสามชั้นย่านทองหล่อ ผู้ก่อตั้งสามคนคือสัตวแพทย์หนึ่ง นักเขียนหนึ่ง และเชฟอดีตที่หนึ่ง หิ้วถุงอาหารส่งเองทุกวันพุธในเขตวัฒนาและคลองเตย",
    paragraphs: [
      "เราเริ่มจากปัญหาของหมาตัวเอง — รับอาหารถุงเดิมมาสามปีแล้วยังคันผิว ขนร่วง ท้องเสียเป็นพัก ๆ เปลี่ยนหลายยี่ห้อก็ยังไม่ดี เลยลองทำเอง ค่อย ๆ ทดลองสูตรเดือนละหนึ่งสูตร เริ่มจากเม็ดเนื้อแกะ",
      "สามปีผ่านไป สูตรของเรามีแปดสูตร ขายผ่านอินสตาแกรมกับเว็บนี้ ไม่เคยใส่ตามห้างไหน เพราะเราอยากรู้จักหมาทุกตัวที่กินอาหารเรา สมาชิกสามพันคนเศษ — บอกชื่อหมา เราจำได้",
    ],
    stats: [
      { k: "Founded", v: "2024" },
      { k: "Recipes", v: "08" },
      { k: "Subscribers", v: "3.2k" },
    ],
  },
};

/* ── media library ──
 * ตอนนี้เก็บไฟล์ลง public/uploads/ + metadata ใน in-memory store (mock) —
 * ชั้น storage แยกอยู่ใน media API route ที่เดียว พร้อมสลับเป็น
 * Supabase Storage bucket ตาม roadmap โดย UI ไม่ต้องแก้ */

export type MediaItem = {
  id: string;
  name: string;
  url: string;
  /** MIME type เช่น image/png */
  type: string;
  /** bytes */
  size: number;
  /** catalog = ภาพสินค้าที่มากับระบบ (ลบไม่ได้) · upload = ไฟล์ที่แอดมินอัปโหลด */
  source: "catalog" | "upload";
  by: string;
  uploadedAt: string;
};

export const SEED_MEDIA: MediaItem[] = [
  { id: "md-001", name: "highland-lamb-kibble.png", url: "/img/products/highland-lamb-kibble.png", type: "image/png", size: 1_258_000, source: "catalog", by: "ระบบ", uploadedAt: "2026-07-01" },
  { id: "md-002", name: "river-salmon-kibble.png", url: "/img/products/river-salmon-kibble.png", type: "image/png", size: 1_215_000, source: "catalog", by: "ระบบ", uploadedAt: "2026-07-01" },
  { id: "md-003", name: "puppy-grass-fed-kibble.png", url: "/img/products/puppy-grass-fed-kibble.png", type: "image/png", size: 1_233_000, source: "catalog", by: "ระบบ", uploadedAt: "2026-07-01" },
  { id: "md-004", name: "duck-confit-stew.png", url: "/img/products/duck-confit-stew.png", type: "image/png", size: 1_186_000, source: "catalog", by: "ระบบ", uploadedAt: "2026-07-01" },
  { id: "md-005", name: "venison-liver-treats.png", url: "/img/products/venison-liver-treats.png", type: "image/png", size: 1_301_000, source: "catalog", by: "ระบบ", uploadedAt: "2026-07-01" },
  { id: "md-006", name: "ocean-mackerel-bites.png", url: "/img/products/ocean-mackerel-bites.png", type: "image/png", size: 1_264_000, source: "catalog", by: "ระบบ", uploadedAt: "2026-07-01" },
  { id: "md-007", name: "antler-chew-medium.png", url: "/img/products/antler-chew-medium.png", type: "image/png", size: 1_329_000, source: "catalog", by: "ระบบ", uploadedAt: "2026-07-01" },
  { id: "md-008", name: "senior-joint-kibble.png", url: "/img/products/senior-joint-kibble.png", type: "image/png", size: 1_222_000, source: "catalog", by: "ระบบ", uploadedAt: "2026-07-01" },
];

/* ── promo codes ── */

export type Promo = {
  code: string;
  type: string;
  scope: string;
  used: number;
  limit: string;
  active: boolean;
};

export const PROMOS: Promo[] = [
  { code: "WELCOME12", type: "ลด 12%", scope: "ลูกค้าใหม่", used: 214, limit: "ไม่จำกัด", active: true },
  { code: "SUB8", type: "ลด 8%", scope: "สมัครรายรอบ", used: 342, limit: "ไม่จำกัด", active: true },
  { code: "PETTO150", type: "ลด ฿150", scope: "ยอดขั้นต่ำ ฿1,000", used: 87, limit: "500 สิทธิ์", active: true },
  { code: "SONGKRAN", type: "ลด 20%", scope: "เทศกาลสงกรานต์", used: 640, limit: "หมดอายุแล้ว", active: false },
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
