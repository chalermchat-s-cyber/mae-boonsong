import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FeedCalculator } from "@/components/landing/FeedCalculator";
import { ProductGrid } from "@/components/landing/ProductGrid";
import { Atelier } from "@/components/landing/Atelier";
import { Footer } from "@/components/landing/Footer";
import { CartDrawer } from "@/components/landing/CartDrawer";
import { CartProvider } from "@/lib/cart-context";
import { PRODUCTS, SHOP } from "./products-data";

const SITE = "https://petto.uplifttech.dev";

const storeJsonLd = {
  "@context": "https://schema.org",
  "@type": "PetStore",
  name: "PETTO — Bangkok dog-food atelier",
  description:
    "Bangkok dog-food atelier. Eight recipes — kibble, wet, treats, chews. Subscribe and save 12%.",
  url: SITE,
  image: `${SITE}${PRODUCTS[0].image}`,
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
    itemListElement: PRODUCTS.slice(0, 4).map((p, i) => ({
      "@type": "Offer",
      position: i + 1,
      itemOffered: {
        "@type": "Product",
        name: p.nameEn,
        image: `${SITE}${p.image}`,
        brand: p.brand,
        category: p.category,
      },
      price: p.bagSizes[1].price,
      priceCurrency: "THB",
    })),
  },
};

export default function HomePage() {
  return (
    <CartProvider>
      <script type="application/ld+json" suppressHydrationWarning>
        {JSON.stringify(storeJsonLd)}
      </script>
      <Navbar />
      <CartDrawer />
      <main id="top">
        <Hero />
        <FeedCalculator />
        <ProductGrid />
        <Atelier />
      </main>
      <Footer />
    </CartProvider>
  );
}
