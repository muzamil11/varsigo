import type { Metadata } from 'next';

export const SITE_NAME = 'NEDHub';

/** Page metadata with matching social tags. Next replaces `openGraph` wholesale
 *  between segments, so each page has to state the shared fields itself,
 *  including the image. `image` is for a page with its own opengraph-image. */
export function pageMetadata({
  title,
  description,
  path,
  image = '/opengraph-image',
  index = true,
}: {
  title: string;
  description: string;
  path?: string;
  image?: string;
  index?: boolean;
}): Metadata {
  const images = [{ url: image, width: 1200, height: 630 }];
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
      images,
      ...(path ? { url: path } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${SITE_NAME}`,
      description,
      images,
    },
  };
}
