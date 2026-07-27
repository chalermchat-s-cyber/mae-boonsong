import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FeedCalculator } from "@/components/landing/FeedCalculator";
import { ProductGrid } from "@/components/landing/ProductGrid";
import { Atelier } from "@/components/landing/Atelier";
import { Footer } from "@/components/landing/Footer";
import { CartDrawer } from "@/components/landing/CartDrawer";
import { CartProvider } from "@/lib/cart-context";
import { store } from "@/lib/admin-store";
import { getStorefrontCatalog } from "@/lib/storefront-catalog";
import { PRODUCTS, SHOP, type Product } from "./products-data";

// อ่าน toggle ของ section จาก settings ทุก request — ปิดจากหลังบ้านแล้วเห็นผลทันที
export const dynamic = "force-dynamic";

const SITE = "https://petto.uplifttech.dev";

const storeJsonLd = (products: Product[]) => ({
  "@context": "https://schema.org",
  "@type": "PetStore",
  name: "PETTO — Bangkok dog-food atelier",
  description:
    "Bangkok dog-food atelier. Eight recipes — kibble, wet, treats, chews. Subscribe and save 12%.",
  url: SITE,
  image: `${SITE}${products[0]?.image ?? PRODUCTS[0].image}`,
  telephone: "+66-2-712-4480",
  email: "hello@petto.uplifttech.dev",
  priceRange: "฿฿",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Soi Thonglor 17, Khlong Tan Nuea",
    addressLocality: "Watthana",
    addressRegion: "Bangkok",
    postalCode: "10110",
    addressCountry: "TH",
  },
  geo: { "@type": "GeoCoordinates", latitude: 13.7437, longitude: 100.5818 },
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "4.8",
    reviewCount: SHOP.reviews,
  },
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "PETTO range",
    itemListElement: products.slice(0, 4).map((p, i) => ({
      "@type": "Offer",
      position: i + 1,
      itemOffered: {
        "@type": "Product",
        name: p.nameEn,
        image: `${SITE}${p.image}`,
        brand: p.brand,
        category: p.category,
      },
      price: p.variants[Math.min(1, p.variants.length - 1)]?.price ?? 0,
      priceCurrency: "THB",
    })),
  },
});

/**
 * Renders the public storefront with the live product catalogue from PostgreSQL.
 * The server fetch keeps product prices and stock aligned with the admin system
 * before the catalogue is passed to the client-side cart.
 */
export default async function HomePage() {
  // Section toggles + เนื้อหา + แคตตาล็อกสินค้า มาจากหลังบ้านทั้งหมด
  // (Hero + ตารางสินค้าเป็นแกน ปิดไม่ได้)
  const { showFeedCalculator, showAtelier, atelier } = store().storefront;
  const { products, categories } = await getStorefrontCatalog();
  return (
    <CartProvider products={products}>
      <script type="application/ld+json" suppressHydrationWarning>
        {JSON.stringify(storeJsonLd(products))}
      </script>
      <Navbar showFeedCalc={showFeedCalculator} showAtelier={showAtelier} />
      <CartDrawer />
      <main id="top">
        <Hero />
        {showFeedCalculator && <FeedCalculator />}
        <ProductGrid products={products} categories={categories} />
        {showAtelier && <Atelier content={atelier} />}
      </main>
      <Footer />
    </CartProvider>
  );
}
