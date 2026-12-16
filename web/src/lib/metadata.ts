import type { Metadata } from 'next';

export const SITE_NAME = 'NEDHub';

/** Page metadata with matching social tags. Next replaces `openGraph` wholesale
 *  between segments, so each page has to state the shared fields itself;
 *  the image still comes from app/opengraph-image.tsx. */
export function pageMetadata({
  title,
  description,
  path,
  index = true,
}: {
  title: string;
  description: string;
  path?: string;
  index?: boolean;
}): Metadata {
  return {
    title,
    description,
    ...(path ? { alternates: { canonical: path } } : {}),
    ...(index ? {} : { robots: { index: false } }),
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      siteName: SITE_NAME,
      locale: 'en_US',
      type: 'website',
      ...(path ? { url: path } : {}),
    },
    twitter: { card: 'summary_large_image', title: `${title} | ${SITE_NAME}`, description },
  };
}
