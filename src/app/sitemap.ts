import type { MetadataRoute } from 'next';
import { PLAYGROUND, SITE } from '@/data/playground';
import { getPublishedPosts, postPath } from '@/data/posts';

/** /sitemap.xml — 홈 · AI 상상 놀이터 · 발행 게시물 · 법적 고지 */
export default function sitemap(): MetadataRoute.Sitemap {
  const published = getPublishedPosts();
  const latest = published
    .map((p) => p.updatedAt ?? p.publishedAt ?? '')
    .filter(Boolean)
    .sort()
    .pop();
  const siteUpdated = latest ? new Date(`${latest}T00:00:00+09:00`) : new Date();

  return [
    { url: `${SITE}/`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: PLAYGROUND.url, lastModified: siteUpdated, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE}/guide/best`, lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
    ...published.map((p) => ({
      url: SITE + postPath(p),
      lastModified: new Date(`${p.updatedAt ?? p.publishedAt ?? latest ?? '2026-12-31'}T00:00:00+09:00`),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    {
      url: `${SITE}/privacy`,
      lastModified: new Date('2026-12-30T00:00:00+09:00'),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE}/data-deletion`,
      lastModified: new Date('2026-12-30T00:00:00+09:00'),
      changeFrequency: 'yearly',
      priority: 0.2,
    },
  ];
}
