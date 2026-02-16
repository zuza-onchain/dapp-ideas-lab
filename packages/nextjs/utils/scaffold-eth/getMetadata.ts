import type { Metadata } from "next";

/**
 * Base URL used by Next.js to generate absolute OpenGraph/Twitter URLs.
 * Prefer an explicitly configured site URL, then Vercel-provided env vars,
 * and finally fall back to localhost for local dev.
 */
const baseUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined) ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
  `http://localhost:${process.env.PORT || 3000}`;
const titleTemplate = "%s | Zuza Labs";

export const getMetadata = ({
  title,
  description,
  imageRelativePath = "/previewofapp.png",
}: {
  title: string;
  description: string;
  imageRelativePath?: string;
}): Metadata => {
  const imageUrl = `${baseUrl}${imageRelativePath}`;

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: title,
      template: titleTemplate,
    },
    description: description,
    openGraph: {
      type: "website",
      siteName: "Zuza Labs",
      url: baseUrl,
      title: {
        default: title,
        template: titleTemplate,
      },
      description: description,
      images: [
        {
          url: imageUrl,
          width: 1109,
          height: 526,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: {
        default: title,
        template: titleTemplate,
      },
      description: description,
      images: [imageUrl],
    },
    icons: {
      icon: [
        {
          url: "/favicon.png",
          sizes: "32x32",
          type: "image/png",
        },
      ],
    },
  };
};
