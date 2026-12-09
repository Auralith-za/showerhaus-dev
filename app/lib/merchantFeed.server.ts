import type {Storefront} from '@shopify/hydrogen';
import {SITE_NAME, SITE_URL, stripHtml} from './seo';

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function extractNumericId(gid: string): string {
  const parts = String(gid || '').split('/');
  return parts[parts.length - 1] || gid;
}

function isValidGtin(barcode: string | null | undefined): boolean {
  if (!barcode) return false;
  const cleaned = barcode.trim();
  return /^\d{8}$|^\d{12,14}$/.test(cleaned);
}

function isShowerProduct(product: any): boolean {
  const pType = (product?.productType || '').toLowerCase();
  const handle = (product?.handle || '').toLowerCase();
  return pType === 'showers' || handle.startsWith('semi-frameless-');
}

function formatPrice(amount: string | number, currencyCode: string): string {
  const num = Number(amount);
  if (!Number.isFinite(num)) return `0.00 ${currencyCode || 'ZAR'}`;
  return `${num.toFixed(2)} ${currencyCode || 'ZAR'}`;
}

function buildVariantLink(
  handle: string,
  selectedOptions: Array<{name: string; value: string}>,
  isMultiVariant: boolean,
): string {
  const baseUrl = `${SITE_URL}/products/${encodeURIComponent(handle)}`;
  if (!isMultiVariant || !selectedOptions?.length) return baseUrl;

  const params = new URLSearchParams();
  for (const opt of selectedOptions) {
    if (opt?.name && opt?.value && opt.value !== 'Default Title') {
      params.set(opt.name, opt.value);
    }
  }
  const qs = params.toString();
  return qs ? `${baseUrl}?${qs}` : baseUrl;
}

/**
 * Fetches all products from the Shopify Storefront API (paginated) and
 * renders a Google Merchant Center compatible RSS 2.0 XML product feed.
 */
export async function generateGoogleMerchantFeedXml(
  storefront: Storefront,
): Promise<string> {
  const allProducts: any[] = [];
  let cursor: string | null = null;
  let hasNextPage = true;
  let pageCount = 0;

  while (hasNextPage && pageCount < 20) {
    pageCount += 1;
    const data: any = await storefront.query(MERCHANT_FEED_PRODUCTS_QUERY, {
      variables: {cursor},
      cache: storefront.CacheShort(),
    });
    const connection = data?.products;
    const nodes = connection?.nodes || [];
    allProducts.push(...nodes);
    hasNextPage = Boolean(connection?.pageInfo?.hasNextPage);
    cursor = connection?.pageInfo?.endCursor || null;
    if (!cursor) break;
  }

  const itemsXml: string[] = [];

  for (const product of allProducts) {
    if (!product?.handle || !product?.title) continue;

    const variants = product?.variants?.nodes || [];
    if (variants.length === 0) continue;

    const isMultiVariant = variants.length > 1;
    const isShower = isShowerProduct(product);
    const groupId = extractNumericId(product.id);
    const brand = product.vendor || SITE_NAME;
    const baseDescription =
      stripHtml(product.description || product.seo?.description || '') ||
      `${product.title} — stocked by ${SITE_NAME} in Durban with nationwide delivery across South Africa.`;
    const truncatedDesc =
      baseDescription.length > 4900
        ? `${baseDescription.slice(0, 4897)}...`
        : baseDescription;

    const productImages: string[] = [];
    if (product.featuredImage?.url) {
      productImages.push(product.featuredImage.url);
    }
    for (const mediaNode of product.media?.nodes || []) {
      const url = mediaNode?.image?.url;
      if (url && !productImages.includes(url)) {
        productImages.push(url);
      }
    }

    const googleProductCategory = isShower
      ? 'Hardware > Plumbing > Plumbing Fixtures'
      : 'Hardware > Hardware Accessories';
    const feedProductType = isShower
      ? 'Showers > Semi-Frameless Showers'
      : `Shower Spares > ${product.productType || 'Parts'}`;

    for (const variant of variants) {
      const priceAmount = Number(variant?.price?.amount);
      if (!Number.isFinite(priceAmount) || priceAmount <= 0) continue;

      const currency = variant?.price?.currencyCode || 'ZAR';
      const compareAtAmount = Number(variant?.compareAtPrice?.amount);
      const hasSalePrice =
        Number.isFinite(compareAtAmount) && compareAtAmount > priceAmount;

      const primaryImage = variant?.image?.url || productImages[0];
      if (!primaryImage) continue;

      const additionalImages = productImages
        .filter((img) => img !== primaryImage)
        .slice(0, 10);

      const variantId = extractNumericId(variant.id);
      const hasVariantTitle =
        variant.title && variant.title !== 'Default Title';
      const rawTitle = hasVariantTitle
        ? `${product.title} - ${variant.title}`
        : product.title;
      const itemTitle =
        rawTitle.length > 150 ? `${rawTitle.slice(0, 147)}...` : rawTitle;

      const link = buildVariantLink(
        product.handle,
        variant.selectedOptions || [],
        isMultiVariant,
      );

      const gtin = isValidGtin(variant.barcode) ? variant.barcode.trim() : null;
      const mpn = variant.sku?.trim() || null;
      const identifierExists = Boolean(gtin || mpn);

      const colorAttr_init = '';
      const productTags: string[] = Array.isArray(product.tags)
        ? product.tags.map((t: string) => t.trim()).filter(Boolean)
        : [];
      const saleTags = productTags.filter((t) =>
        /sale|christmas|black\s*friday|special|discount|reduced/i.test(t),
      );
      const customLabel0 =
        saleTags.length > 0
          ? saleTags.join(', ')
          : hasSalePrice
            ? 'On-Sale'
            : '';

      let colorAttr = colorAttr_init;
      let sizeAttr = '';
      for (const opt of variant.selectedOptions || []) {
        const optName = (opt?.name || '').toLowerCase();
        const optVal = opt?.value?.trim();
        if (!optVal || optVal === 'Default Title') continue;
        if (
          !colorAttr &&
          (optName.includes('finish') ||
            optName.includes('colour') ||
            optName.includes('color'))
        ) {
          colorAttr = optVal;
        } else if (
          !sizeAttr &&
          (optName.includes('size') ||
            optName.includes('width') ||
            optName.includes('length') ||
            optName.includes('height') ||
            optName.includes('dimension'))
        ) {
          sizeAttr = optVal;
        }
      }

      const tags: string[] = [
        `      <g:id>${escapeXml(variantId)}</g:id>`,
        ...(isMultiVariant
          ? [`      <g:item_group_id>${escapeXml(groupId)}</g:item_group_id>`]
          : []),
        `      <g:title>${escapeXml(itemTitle)}</g:title>`,
        `      <g:description>${escapeXml(truncatedDesc)}</g:description>`,
        `      <g:link>${escapeXml(link)}</g:link>`,
        `      <g:image_link>${escapeXml(primaryImage)}</g:image_link>`,
        ...additionalImages.map(
          (img) =>
            `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`,
        ),
        `      <g:availability>${variant.availableForSale ? 'in_stock' : 'out_of_stock'}</g:availability>`,
        `      <g:price>${escapeXml(
          formatPrice(hasSalePrice ? compareAtAmount : priceAmount, currency),
        )}</g:price>`,
        ...(hasSalePrice
          ? [
              `      <g:sale_price>${escapeXml(
                formatPrice(priceAmount, currency),
              )}</g:sale_price>`,
            ]
          : []),
        `      <g:brand>${escapeXml(brand)}</g:brand>`,
        `      <g:condition>new</g:condition>`,
        ...(gtin ? [`      <g:gtin>${escapeXml(gtin)}</g:gtin>`] : []),
        ...(mpn ? [`      <g:mpn>${escapeXml(mpn)}</g:mpn>`] : []),
        ...(!identifierExists
          ? [`      <g:identifier_exists>false</g:identifier_exists>`]
          : []),
        `      <g:google_product_category>${escapeXml(googleProductCategory)}</g:google_product_category>`,
        `      <g:product_type>${escapeXml(feedProductType)}</g:product_type>`,
        ...(customLabel0
          ? [`      <g:custom_label_0>${escapeXml(customLabel0)}</g:custom_label_0>`]
          : []),
        ...(colorAttr ? [`      <g:color>${escapeXml(colorAttr)}</g:color>`] : []),
        ...(sizeAttr ? [`      <g:size>${escapeXml(sizeAttr)}</g:size>`] : []),
        `      <g:shipping>\n        <g:country>ZA</g:country>\n      </g:shipping>`,
      ];

      itemsXml.push(`    <item>\n${tags.join('\n')}\n    </item>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(SITE_NAME)} - Google Merchant Product Feed</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>Standard semi-frameless showers, enclosures, bath screens, and genuine shower spares from ${escapeXml(SITE_NAME)} South Africa.</description>
${itemsXml.join('\n')}
  </channel>
</rss>`;
}

const MERCHANT_FEED_PRODUCTS_QUERY = `#graphql
  query MerchantFeedProducts(
    $cursor: String
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    products(first: 100, after: $cursor, sortKey: PRODUCT_TYPE) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        handle
        title
        description
        productType
        vendor
        tags
        seo {
          description
        }
        featuredImage {
          url
        }
        media(first: 12) {
          nodes {
            ... on MediaImage {
              image {
                url
              }
            }
          }
        }
        variants(first: 100) {
          nodes {
            id
            title
            sku
            barcode
            availableForSale
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
            image {
              url
            }
            selectedOptions {
              name
              value
            }
          }
        }
      }
    }
  }
` as const;
