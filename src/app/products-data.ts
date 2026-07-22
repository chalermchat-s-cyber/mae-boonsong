// PETTO — Bangkok dog-food retailer (retro-magazine minimal).
// Eight products. Each ships in three bag sizes. Subscription pricing
// is computed at runtime in cart-context.

export type BagSize = "1kg" | "3kg" | "8kg";

export type SubscriptionInterval = "one-time" | "4w" | "6w" | "8w";

export type Product = {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  brand: string;
  category: Category;
  lifeStage: "puppy" | "adult" | "senior" | "all";
  protein: string; // "Lamb · barley", "Salmon · sweet potato"
  pricePerKg: number; // THB per kg — base
  bagSizes: { size: BagSize; kg: number; price: number; stock: number }[];
  rating: number;
  ratingCount: number;
  image: string;
  ingredients: string[]; // top 8
  guaranteedAnalysis: { k: string; v: string }[];
  description: string;
  badge?: "bestseller" | "new" | "vet-formulated" | null;
};

export type Category = "kibble" | "wet" | "treats" | "chews";

export const CATEGORIES: { id: Category; label: string; th: string }[] = [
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
    bagSizes: [
      { size: "1kg", kg: 1, price: 380, stock: 142 },
      { size: "3kg", kg: 3, price: 960, stock: 87 },
      { size: "8kg", kg: 8, price: 2280, stock: 34 },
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
    bagSizes: [
      { size: "1kg", kg: 1, price: 420, stock: 96 },
      { size: "3kg", kg: 3, price: 1080, stock: 52 },
      { size: "8kg", kg: 8, price: 2540, stock: 28 },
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
    bagSizes: [
      { size: "1kg", kg: 1, price: 440, stock: 68 },
      { size: "3kg", kg: 3, price: 1140, stock: 41 },
      { size: "8kg", kg: 8, price: 2680, stock: 19 },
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
    bagSizes: [
      { size: "1kg", kg: 1, price: 320, stock: 124 },
      { size: "3kg", kg: 3, price: 840, stock: 78 },
      { size: "8kg", kg: 8, price: 1980, stock: 26 },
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
    bagSizes: [
      { size: "1kg", kg: 0.2, price: 180, stock: 218 },
      { size: "3kg", kg: 0.5, price: 380, stock: 142 },
      { size: "8kg", kg: 1, price: 680, stock: 68 },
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
    bagSizes: [
      { size: "1kg", kg: 0.15, price: 160, stock: 184 },
      { size: "3kg", kg: 0.4, price: 320, stock: 96 },
      { size: "8kg", kg: 0.8, price: 540, stock: 42 },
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
    bagSizes: [
      { size: "1kg", kg: 1, price: 480, stock: 56 },
      { size: "3kg", kg: 1, price: 920, stock: 32 }, // 2-pack
      { size: "8kg", kg: 1, price: 1680, stock: 14 }, // 4-pack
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
    bagSizes: [
      { size: "1kg", kg: 1, price: 400, stock: 78 },
      { size: "3kg", kg: 3, price: 1020, stock: 41 },
      { size: "8kg", kg: 8, price: 2420, stock: 22 },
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
  name: "PETTO",
  tagline: "For the long walk",
  th: "อาหารคู่ใจหมา · สำหรับการเดินไกล",
  reviews: PRODUCTS.reduce((a, p) => a + p.ratingCount, 0),
  subscribers: 3247,
  shipFrom: "ทองหล่อ · กรุงเทพฯ",
};
