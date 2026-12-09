/**
 * Extracts and formats badge tags for a product from Shopify tags and compare-at pricing.
 * Supports any current or future tags created in Shopify (e.g. 'on-sale', 'reduced', 'new', etc.)
 */
export function getProductBadges(product?: {
  tags?: string[];
  priceRange?: any;
  compareAtPriceRange?: any;
  compareAtPrice?: any;
  price?: any;
}): string[] {
  if (!product) return [];

  const badges: string[] = [];
  const tags = product.tags || [];

  // Temporarily hide Black Friday 26 tag on the frontend while keeping it in Shopify
  const HIDDEN_FRONTEND_TAGS = new Set(['black friday 26']);

  // Add all Shopify product tags (excluding temporarily hidden frontend tags)
  for (const tag of tags) {
    const cleanTag = tag.trim();
    if (cleanTag && !HIDDEN_FRONTEND_TAGS.has(cleanTag.toLowerCase())) {
      badges.push(cleanTag);
    }
  }

  // Check if compare-at-price is active
  const compareAtPrice =
    product.compareAtPrice ||
    product.compareAtPriceRange?.minVariantPrice;
  const price =
    product.price ||
    product.priceRange?.minVariantPrice;

  const isOnSale =
    compareAtPrice &&
    price &&
    parseFloat(compareAtPrice.amount) > 0 &&
    parseFloat(compareAtPrice.amount) !== parseFloat(price.amount);

  if (isOnSale) {
    const hasSaleTag = badges.some((b) =>
      ['sale', 'on-sale', 'on sale', 'reduced', 'discount'].includes(
        b.toLowerCase(),
      ),
    );
    if (!hasSaleTag) {
      badges.push('On-Sale');
    }
  }

  // Deduplicate case-insensitively
  const uniqueBadges: string[] = [];
  const seenLower = new Set<string>();
  for (const b of badges) {
    const lower = b.toLowerCase();
    if (!seenLower.has(lower)) {
      seenLower.add(lower);
      uniqueBadges.push(b);
    }
  }

  return uniqueBadges;
}

export function isChristmasBadge(badge: string): boolean {
  return /christmas/i.test(badge);
}

export function getBadgeClassName(
  badge: string,
  size: 'sm' | 'md' = 'sm',
): string {
  const sizeClasses =
    size === 'sm' ? 'text-[9px] px-2 py-0.5' : 'text-[10px] px-2.5 py-1';

  if (isChristmasBadge(badge)) {
    return `inline-flex items-center gap-1 bg-gradient-to-r from-[#14532d] to-[#166534] text-white border border-[#fbbf24]/70 font-sans font-bold uppercase tracking-wider shadow-sm rounded-xs ${sizeClasses}`;
  }

  return `inline-flex items-center bg-red-600 text-white font-sans font-bold uppercase tracking-wider shadow-sm rounded-xs ${sizeClasses}`;
}
