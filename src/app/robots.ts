import type { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/docs', '/api/health'],
      disallow: ['/admin', '/api/admin/', '/api/osint/', '/api/scanner'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
