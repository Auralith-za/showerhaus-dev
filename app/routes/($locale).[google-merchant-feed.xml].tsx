import type {LoaderFunctionArgs} from 'react-router';
import {generateGoogleMerchantFeedXml} from '~/lib/merchantFeed.server';

/**
 * Serves /google-merchant-feed.xml for Google Merchant Center scheduled fetch.
 */
export async function loader({context: {storefront}}: LoaderFunctionArgs) {
  const xml = await generateGoogleMerchantFeedXml(storefront);
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, max-age=${60 * 60}`,
    },
  });
}
