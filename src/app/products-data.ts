// PETTO — Bangkok dog-food retailer (retro-magazine minimal).
// Eight products. Each ships in three bag sizes. Subscription pricing
// is computed at runtime in cart-context.

/**
 * ตัวเลือกของสินค้า (item variant) — generic ไม่ผูกกับ "ถุงอาหารหมา":
 * จะเป็นขนาดถุง, ไซซ์, แพ็ค, รสชาติ ฯลฯ ก็ได้ ราคา/สต๊อกแยกต่อ variant
 * (stock ที่นี่คือยอดตั้งต้น — ความเคลื่อนไหวจริงอยู่ใน stock ledger)
 */
export type Variant = {
  id: string;
  name: string;
  /** รายละเอียดเสริม เช่น น้ำหนัก/หน่วย/คำอธิบายสั้น */
  detail?: string;
  price: number;
  stock: number;
};

export type SubscriptionInterval = "one-time" | "4w" | "6w" | "8w";

export type Product = {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  brand: string;
  category: Category;
  lifeStage: string; // id จาก LIFE_STAGES (จัดการได้จากหลังบ้าน)
  protein: string; // "Lamb · barley", "Salmon · sweet potato"
  pricePerKg: number; // THB per kg — base
  variants: Variant[];
  rating: number;
  ratingCount: number;
  image: string;
  ingredients: string[]; // top 8
  guaranteedAnalysis: { k: string; v: string }[];
  description: string;
  badge?: "bestseller" | "new" | "vet-formulated" | null;
  /**
   * เปิด/ปิดตัวเลือกบนการ์ดหน้าร้าน "เป็นรายสินค้า" — ไม่กำหนด = เปิดทั้งคู่
   * - sizeChoice: ตัวเลือกขนาดถุง (ปิดแล้วขายเฉพาะถุง 3kg ราคาเดียว)
   * - subscriptionChoice: ตัวเลือกการบริโภค/สมัครรายรอบ (ปิดแล้วซื้อครั้งเดียวเท่านั้น)
   */
  storefrontOptions?: { sizeChoice?: boolean; subscriptionChoice?: boolean };
};

/**
 * หมวดหมู่เป็น dynamic แล้ว (จัดการได้จาก ตั้งค่า → หมวดหมู่สินค้า) — id เลยเป็น
 * string เปิดกว้าง ไม่ใช่ union ตายตัว; รายการด้านล่างคือ seed ตั้งต้นของ store
 */
export type Category = string;

export type CategoryDef = { id: string; label: string; th: string };

export type LifeStageDef = { id: string; th: string };

/** ช่วงวัย — dynamic เหมือนหมวดหมู่ (จัดการได้จาก admin) — รายการนี้คือ seed */
export const LIFE_STAGES: LifeStageDef[] = [
  { id: "puppy", th: "ลูกสุนัข" },
  { id: "adult", th: "โตเต็มวัย" },
  { id: "senior", th: "สูงวัย" },
  { id: "all", th: "ทุกช่วงวัย" },
];

export const CATEGORIES: CategoryDef[] = [
  { id: "kibble", label: "Kibble", th: "อาหารเม็ด" },
  { id: "wet", label: "Wet food", th: "อาหารเปียก" },
  { id: "treats", label: "Treats", th: "ขนม" },
  { id: "chews", label: "Chews", th: "แท่งขบเคี้ยว" },
];

export const SUBSCRIPTION_INTERVALS: {
  id: SubscriptionInterval;
  label: string;
  th: string;
  discount: number;
}[] = [
  { id: "one-time", label: "One-time", th: "ครั้งเดียว", discount: 0 },
  { id: "4w", label: "Every 4 weeks", th: "ทุก 4 สัปดาห์", discount: 0.12 },
  { id: "6w", label: "Every 6 weeks", th: "ทุก 6 สัปดาห์", discount: 0.10 },
  { id: "8w", label: "Every 8 weeks", th: "ทุก 8 สัปดาห์", discount: 0.08 },
];

export const PRODUCTS: Product[] = [
  {
    id: "k-001",
    slug: "highland-lamb-kibble",
    name: "เม็ดแกะไฮแลนด์",
    nameEn: "Highland Lamb Kibble",
    brand: "PETTO",
    category: "kibble",
    lifeStage: "adult",
    protein: "Lamb · barley",
    pricePerKg: 320,
    variants: [
      { id: "1kg", name: "1kg", detail: "1 กก.", price: 380, stock: 142 },
      { id: "3kg", name: "3kg", detail: "3 กก.", price: 960, stock: 87 },
      { id: "8kg", name: "8kg", detail: "8 กก.", price: 2280, stock: 34 },
    ],
    rating: 4.9,
    ratingCount: 1428,
    image: "/img/products/highland-lamb-kibble.png",
    ingredients: [
      "Free-range New Zealand lamb (62%)",
      "Whole barley",
      "Sweet potato",
      "Carrot",
      "Salmon oil",
      "Brewer's yeast",
      "Pumpkin seed",
      "Sea kelp",
    ],
    guaranteedAnalysis: [
      { k: "Protein", v: "26% min" },
      { k: "Fat", v: "14% min" },
      { k: "Fibre", v: "4% max" },
      { k: "Moisture", v: "10% max" },
      { k: "Calcium", v: "1.1%" },
      { k: "Omega-3", v: "0.6% min" },
    ],
    description:
      "อาหารเม็ดเนื้อแกะนิวซีแลนด์ปลอดฮอร์โมน เกรนน้อย พลังงานสูง สำหรับหมาผู้ใหญ่ที่ออกแบบมาให้กระเพาะอ่อนไหวย่อยง่าย",
    badge: "bestseller",
  },
  {
    id: "k-002",
    slug: "river-salmon-kibble",
    name: "เม็ดแซลม่อนแม่น้ำ",
    nameEn: "River Salmon Kibble",
    brand: "PETTO",
    category: "kibble",
    lifeStage: "all",
    protein: "Salmon · sweet potato",
    pricePerKg: 360,
    variants: [
      { id: "1kg", name: "1kg", detail: "1 กก.", price: 420, stock: 96 },
      { id: "3kg", name: "3kg", detail: "3 กก.", price: 1080, stock: 52 },
      { id: "8kg", name: "8kg", detail: "8 กก.", price: 2540, stock: 28 },
    ],
    rating: 4.8,
    ratingCount: 1167,
    image: "/img/products/river-salmon-kibble.png",
    ingredients: [
      "Wild-caught Atlantic salmon (58%)",
      "Sweet potato",
      "Brown rice",
      "Salmon meal",
      "Salmon oil",
      "Cranberry",
      "Spinach",
      "Rosemary extract",
    ],
    guaranteedAnalysis: [
      { k: "Protein", v: "28% min" },
      { k: "Fat", v: "16% min" },
      { k: "Fibre", v: "3.5% max" },
      { k: "Moisture", v: "10% max" },
      { k: "Omega-3", v: "1.4% min" },
      { k: "DHA", v: "0.25% min" },
    ],
    description:
      "อาหารเม็ดแซลม่อนป่า โอเมก้า 3 สูงกว่าทั่วไป 2 เท่า ขนเป็นเงา ลดอาการแพ้ผิวหนัง เหมาะกับหมาทุกช่วงวัย",
    badge: "vet-formulated",
  },
  {
    id: "k-003",
    slug: "puppy-grass-fed-kibble",
    name: "เม็ดลูกหมาเนื้อหญ้า",
    nameEn: "Grass-Fed Puppy Kibble",
    brand: "PETTO",
    category: "kibble",
    lifeStage: "puppy",
    protein: "Beef · pumpkin",
    pricePerKg: 380,
    variants: [
      { id: "1kg", name: "1kg", detail: "1 กก.", price: 440, stock: 68 },
      { id: "3kg", name: "3kg", detail: "3 กก.", price: 1140, stock: 41 },
      { id: "8kg", name: "8kg", detail: "8 กก.", price: 2680, stock: 19 },
    ],
    rating: 4.9,
    ratingCount: 824,
    image: "/img/products/puppy-grass-fed-kibble.png",
    ingredients: [
      "Grass-fed Australian beef (60%)",
      "Beef liver",
      "Pumpkin",
      "Quinoa",
      "Goat milk powder",
      "Chia seed",
      "Egg yolk",
      "Calcium phosphate",
    ],
    guaranteedAnalysis: [
      { k: "Protein", v: "30% min" },
      { k: "Fat", v: "18% min" },
      { k: "Fibre", v: "3% max" },
      { k: "Moisture", v: "10% max" },
      { k: "Calcium", v: "1.4%" },
      { k: "DHA", v: "0.30% min" },
    ],
    description:
      "อาหารลูกหมา 8 สัปดาห์ถึง 12 เดือน เนื้อวัวเลี้ยงด้วยหญ้า ไม่มีเกรน DHA สูงสำหรับพัฒนาสมอง",
    badge: "new",
  },
  {
    id: "w-001",
    slug: "duck-confit-stew",
    name: "สตูเป็ดคอนฟี",
    nameEn: "Duck Confit Stew",
    brand: "PETTO",
    category: "wet",
    lifeStage: "adult",
    protein: "Duck · root veg",
    pricePerKg: 280,
    variants: [
      { id: "1kg", name: "1kg", detail: "1 กก.", price: 320, stock: 124 },
      { id: "3kg", name: "3kg", detail: "3 กก.", price: 840, stock: 78 },
      { id: "8kg", name: "8kg", detail: "8 กก.", price: 1980, stock: 26 },
    ],
    rating: 4.7,
    ratingCount: 612,
    image: "/img/products/duck-confit-stew.png",
    ingredients: [
      "Slow-cooked French duck (54%)",
      "Carrot",
      "Sweet potato",
      "Parsnip",
      "Duck broth",
      "Olive oil",
      "Thyme",
      "Apple cider vinegar",
    ],
    guaranteedAnalysis: [
      { k: "Protein", v: "10% min" },
      { k: "Fat", v: "7% min" },
      { k: "Fibre", v: "1.5% max" },
      { k: "Moisture", v: "78% max" },
    ],
    description:
      "สตูเป็ดตุ๋นช้าแบบคอนฟี เนื้อนุ่มเข้าเขี้ยว ผักรากบดละเอียด ราดบนเม็ดได้ หรือกินเดี่ยวก็ดี",
    badge: null,
  },
  {
    id: "t-001",
    slug: "venison-liver-treats",
    name: "ตับกวางอบแห้ง",
    nameEn: "Venison Liver Treats",
    brand: "PETTO",
    category: "treats",
    lifeStage: "all",
    protein: "Venison liver",
    pricePerKg: 480,
    variants: [
      { id: "1kg", name: "200g", detail: "0.2 กก.", price: 180, stock: 218 },
      { id: "3kg", name: "500g", detail: "0.5 กก.", price: 380, stock: 142 },
      { id: "8kg", name: "1kg", detail: "1 กก.", price: 680, stock: 68 },
    ],
    rating: 4.9,
    ratingCount: 2341,
    image: "/img/products/venison-liver-treats.png",
    ingredients: [
      "Wild venison liver (100%)",
    ],
    guaranteedAnalysis: [
      { k: "Protein", v: "62% min" },
      { k: "Fat", v: "12% min" },
      { k: "Fibre", v: "1% max" },
      { k: "Moisture", v: "8% max" },
    ],
    description:
      "ตับกวางป่าอบแห้งช้าๆ 18 ชั่วโมง ไม่ปรุงรส ไม่ใส่เกลือ สำหรับฝึกหรือให้เป็นรางวัล หมาทุกตัวบ้าตอนได้กลิ่น",
    badge: "bestseller",
  },
  {
    id: "t-002",
    slug: "ocean-mackerel-bites",
    name: "ปลาทูทอดกรอบ",
    nameEn: "Ocean Mackerel Bites",
    brand: "PETTO",
    category: "treats",
    lifeStage: "all",
    protein: "Mackerel",
    pricePerKg: 520,
    variants: [
      { id: "1kg", name: "150g", detail: "0.15 กก.", price: 160, stock: 184 },
      { id: "3kg", name: "400g", detail: "0.4 กก.", price: 320, stock: 96 },
      { id: "8kg", name: "800g", detail: "0.8 กก.", price: 540, stock: 42 },
    ],
    rating: 4.6,
    ratingCount: 487,
    image: "/img/products/ocean-mackerel-bites.png",
    ingredients: [
      "Atlantic mackerel (96%)",
      "Sea salt (trace)",
    ],
    guaranteedAnalysis: [
      { k: "Protein", v: "56% min" },
      { k: "Fat", v: "22% min" },
      { k: "Omega-3", v: "8.5% min" },
      { k: "Moisture", v: "10% max" },
    ],
    description:
      "ปลาทูแอตแลนติกทอดกรอบในเตาแบบโลโซ ไม่ใช้น้ำมัน โอเมก้า 3 สูง สำหรับหมาขนเปื้อนหรือผิวแห้ง",
    badge: null,
  },
  {
    id: "c-001",
    slug: "antler-chew-medium",
    name: "เขากวางขบเคี้ยว",
    nameEn: "Elk Antler Chew · Medium",
    brand: "PETTO",
    category: "chews",
    lifeStage: "adult",
    protein: "Elk antler",
    pricePerKg: 0,
    variants: [
      { id: "1kg", name: "1kg", detail: "1 กก.", price: 480, stock: 56 },
      { id: "3kg", name: "2-pack", detail: "1 กก./ชิ้น", price: 920, stock: 32 },
      { id: "8kg", name: "4-pack", detail: "1 กก./ชิ้น", price: 1680, stock: 14 },
    ],
    rating: 4.8,
    ratingCount: 692,
    image: "/img/products/antler-chew-medium.png",
    ingredients: [
      "100% wild-shed elk antler (Montana, USA)",
    ],
    guaranteedAnalysis: [
      { k: "Mineral", v: "Calcium 19% · Phosphorus 9%" },
      { k: "Type", v: "Naturally shed" },
      { k: "Lifespan", v: "3–6 months per piece" },
    ],
    description:
      "เขากวางหลุดเองตามธรรมชาติจาก Montana แท่งกลาง เหมาะกับหมา 10-20 กิโล แทะได้นานสุด 6 เดือน ไม่แตกเป็นเสี้ยน",
    badge: "vet-formulated",
  },
  {
    id: "k-004",
    slug: "senior-joint-kibble",
    name: "เม็ดหมาวัยอาวุโส",
    nameEn: "Senior Joint Support Kibble",
    brand: "PETTO",
    category: "kibble",
    lifeStage: "senior",
    protein: "Chicken · turmeric",
    pricePerKg: 340,
    variants: [
      { id: "1kg", name: "1kg", detail: "1 กก.", price: 400, stock: 78 },
      { id: "3kg", name: "3kg", detail: "3 กก.", price: 1020, stock: 41 },
      { id: "8kg", name: "8kg", detail: "8 กก.", price: 2420, stock: 22 },
    ],
    rating: 4.7,
    ratingCount: 543,
    image: "/img/products/senior-joint-kibble.png",
    ingredients: [
      "Free-range chicken (55%)",
      "Brown rice",
      "Turmeric",
      "Green-lipped mussel",
      "Glucosamine",
      "Chondroitin",
      "Blueberry",
      "Salmon oil",
    ],
    guaranteedAnalysis: [
      { k: "Protein", v: "24% min" },
      { k: "Fat", v: "12% min" },
      { k: "Fibre", v: "4.5% max" },
      { k: "Moisture", v: "10% max" },
      { k: "Glucosamine", v: "750 mg/kg" },
      { k: "Chondroitin", v: "500 mg/kg" },
    ],
    description:
      "อาหารหมาวัยอาวุโส 7+ ปี กลูโคซามีน + คอนดรอยตินบำรุงข้อ ขมิ้นชันลดอักเสบ พลังงานต่ำลง 12% เพื่อให้ไม่อ้วน",
    badge: "vet-formulated",
  },
];

export const SHOP = {
  name: "Mae Boonsong",
  tagline: "Mae Boonsong",
  th: "อาหารคู่ใจหมา · สำหรับการเดินไกล",
  reviews: PRODUCTS.reduce((a, p) => a + p.ratingCount, 0),
  subscribers: 3247,
  shipFrom: "ทองหล่อ · กรุงเทพฯ",
};
