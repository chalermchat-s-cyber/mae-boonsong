import type { Metadata } from "next";
import localFont from "next/font/local";
import { Plus_Jakarta_Sans, Outfit } from "next/font/google";
import "@/style/globals.css";

const lineSeedSans = localFont({
  src: [
    { path: "../../public/fonts/LINESeedSans/LINESeedSansTH_W_Th.woff2", weight: "100", style: "normal" },
    { path: "../../public/fonts/LINESeedSans/LINESeedSansTH_W_He.woff2", weight: "300", style: "normal" },
    { path: "../../public/fonts/LINESeedSans/LINESeedSansTH_W_Rg.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/LINESeedSans/LINESeedSansTH_W_Bd.woff2", weight: "700", style: "normal" },
    { path: "../../public/fonts/LINESeedSans/LINESeedSansTH_W_XBd.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-line-seed",
  display: "swap",
  preload: true,
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
  weight: ["400", "500", "600"],
});

const SITE = "https://petto.uplifttech.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "PETTO — For the long walk",
    template: "%s · PETTO",
  },
  description:
    "PETTO — อาหารคู่ใจหมา เม็ดเนื้อแกะนิวซีแลนด์ แซลม่อนป่า ขนมตับกวาง เขากวางขบเคี้ยว ส่งฟรีทั่วกรุงเทพ สมัครรับเป็นรอบลด 12% · A Bangkok dog-food retailer. Highland lamb, river salmon, venison treats, antler chews. Delivered weekly. Subscribe and save.",
  keywords: [
    "PETTO",
    "dog food Bangkok",
    "premium dog food Thailand",
    "อาหารหมา พรีเมียม",
    "อาหารหมา ส่งฟรี",
    "subscription dog food",
    "เม็ดหมา แกะ",
  ],
  authors: [{ name: "PETTO Atelier" }],
  creator: "PETTO Atelier",
  publisher: "Uplift Technology Co., Ltd.",
  category: "PetSupplies",
  openGraph: {
    title: "PETTO — For the long walk",
    description:
      "Premium dog food, delivered weekly. Subscribe and save 12%.",
    url: SITE,
    type: "website",
    locale: "th_TH",
    alternateLocale: ["en_US"],
    siteName: "PETTO",
  },
  twitter: {
    card: "summary_large_image",
    title: "PETTO — For the long walk",
    description: "Premium dog food, delivered weekly.",
  },
  alternates: {
    canonical: "/",
    languages: { "th-TH": "/", "en-US": "/", "x-default": "/" },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href="/img/products/highland-lamb-kibble.png" fetchPriority="high" />
        <link rel="preload" as="image" href="/img/products/river-salmon-kibble.png" fetchPriority="high" />
        <link rel="preload" as="image" href="/img/products/venison-liver-treats.png" />
      </head>
      <body
        className={`${lineSeedSans.variable} ${jakarta.variable} ${outfit.variable} font-sans antialiased bg-background`}
      >
        {children}
      </body>
    </html>
  );
}
