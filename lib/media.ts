import type { Product, ProductMedia } from "@/lib/products";

/**
 * Check if a URL is a real, usable URL (http/https or absolute path)
 * Returns false for placeholder/sample URLs like "sample://..."
 */
export function isRealUrl(url: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url) || url.startsWith("/");
}

/**
 * Get the first valid image URL from a product's media array
 * Returns null if no valid image is found
 */
export function getProductImage(product: Product): string | null {
  const first = product.media?.[0];
  if (first && isRealUrl(first.url) && first.type !== "video") {
    return first.url;
  }
  return null;
}

/**
 * Get all valid image URLs from a product's media array
 */
export function getProductImages(product: Product): string[] {
  if (!product.media || !Array.isArray(product.media)) return [];
  return product.media
    .filter((m) => isRealUrl(m.url) && m.type !== "video")
    .map((m) => m.url);
}

/**
 * Check if a product has any real images (not sample:// placeholders)
 */
export function hasRealImages(product: Product): boolean {
  return getProductImages(product).length > 0;
}

/**
 * Get a placeholder image URL for products without real images
 * Uses the gothic PHOTO placeholder pattern
 */
export function getPlaceholderImage(productName?: string): string {
  const name = productName || "Product";
  return `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
      <rect width="400" height="500" fill="#1a1a1a"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
            font-family="Georgia, serif" font-size="24" fill="#666" font-style="italic">
        ${name}
      </text>
      <text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle"
            font-family="Georgia, serif" font-size="14" fill="#444" font-style="italic">
        PHOTO
      </text>
    </svg>
  `)}`;
}

/**
 * Resolve a product's display image - returns real image if available, otherwise placeholder
 */
export function resolveProductImage(product: Product): string {
  const realImage = getProductImage(product);
  if (realImage) return realImage;
  return getPlaceholderImage(product.name);
}

// Re-export for backward compatibility
export { isRealUrl } from "./media";