import type { MetadataRoute } from 'next';
import { SITE } from '@/data/playground';

/** /robots.txt — 전체 허용, 관리자·API 경로만 차단 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/api'],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
