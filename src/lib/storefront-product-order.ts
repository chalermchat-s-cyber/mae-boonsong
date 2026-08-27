import type { Product } from "@/app/products-data";

export function featuredRank(product: Product) {
  if (product.badge === "bestseller") return 0;
  if (product.badge === "new") return 1;
  return 2;
}

function shuffleInPlace<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Builds a stable display-rank map for non-featured products on the server.
 * Pass the result to client components so SSR and hydration stay aligned.
 */
export function buildRegularProductDisplayRanks(
  products: Product[],
): Record<string, number> {
  const regular = products.filter((product) => featuredRank(product) === 2);
  const ranks: Record<string, number> = {};
  shuffleInPlace([...regular]).forEach((product, index) => {
    ranks[product.id] = index;
  });
  return ranks;
}
