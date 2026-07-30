import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FeedCalculator } from "@/components/landing/FeedCalculator";
import { ProductGrid } from "@/components/landing/ProductGrid";
import { Atelier } from "@/components/landing/Atelier";
import { Footer } from "@/components/landing/Footer";
import { CartDrawer } from "@/components/landing/CartDrawer";
import { CartProvider } from "@/lib/cart-context";
import { getStorefrontCatalog } from "@/lib/storefront-catalog";
import { getStorefrontSettings } from "@/lib/storefront-settings";
import {
  configuredSubscriptionIntervals,
  getStoreConfiguration,
  type StoreConfiguration,
} from "@/lib/store-configuration";
import { PRODUCTS, SHOP, type Product } from "./products-data";

// อ่าน toggle ของ section จาก settings ทุก request — ปิดจากหลังบ้านแล้วเห็นผลทันที
export const dynamic = "force-dynamic";

const SITE = "https://petto.uplifttech.dev";

const storeJsonLd = (
  products: Product[],
  configuration: StoreConfiguration,
) => ({
  "@context": "https://schema.org",
  "@type": "PetStore",
  name: `${configuration.store.name} — Bangkok dog-food atelier`,
  description:
    "Bangkok dog-food atelier. Eight recipes — kibble, wet, treats, chews. Subscribe and save 12%.",
  url: SITE,
  image: `${SITE}${products[0]?.image ?? PRODUCTS[0].image}`,
  email: configuration.store.email,
  telephone: configuration.store.phone,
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
    name: `${configuration.store.name} range`,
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
  const [
    { products, categories },
    storeConfiguration,
    storefrontSettings,
  ] = await Promise.all([
    getStorefrontCatalog(),
    getStoreConfiguration(),
    getStorefrontSettings(),
  ]);
  const { showFeedCalculator, showAtelier, atelier } = storefrontSettings;
  const subscriptionIntervals =
    configuredSubscriptionIntervals(storeConfiguration);
  return (
    <CartProvider
      products={products}
      subscriptionIntervals={subscriptionIntervals}
    >
      <script type="application/ld+json" suppressHydrationWarning>
        {JSON.stringify(storeJsonLd(products, storeConfiguration))}
      </script>
      <Navbar
        storeName={storeConfiguration.store.name}
        showFeedCalc={showFeedCalculator}
        showAtelier={showAtelier}
      />
      <CartDrawer shipping={storeConfiguration.shipping} />
      <main id="top">
        <Hero />
        {showFeedCalculator && <FeedCalculator />}
        <ProductGrid
          products={products}
          categories={categories}
          subscriptionIntervals={subscriptionIntervals}
        />
        {showAtelier && <Atelier content={atelier} />}
      </main>
      <Footer configuration={storeConfiguration} />
    </CartProvider>
  );
}
