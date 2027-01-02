import type { Metadata } from 'next';
import Hub from '@/components/playground/Hub';
import { Footer, JsonLd } from '@/components/playground/parts';
import s from '@/components/playground/playground.module.css';
import { PLAYGROUND, SITE } from '@/data/playground';
import { getCategoryCounts, getLastUpdated, getPublishedPosts, toCardPost } from '@/data/posts';

/** NEW·업데이트 라벨이 날짜에 따라 갱신되도록 하루 주기로 재생성 */
export const revalidate = 86400;

const title = `${PLAYGROUND.name} — AI 도구·콘텐츠·자동화 정보`;
const ogImage = '/images/playground/awesome-pickle-og.jpg';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { absolute: title },
  description: PLAYGROUND.description,
  keywords: ['AI 상상 놀이터', '메종디아트', 'AI 도구', 'AI 스킬', '콘텐츠 제작', '업무 자동화', '부업', '프롬프트'],
  alternates: {
    canonical: PLAYGROUND.url,
    types: { 'application/rss+xml': '/rss.xml' },
  },
  openGraph: {
    title,
    description: PLAYGROUND.description,
    url: PLAYGROUND.url,
    type: 'website',
    locale: 'ko_KR',
    siteName: PLAYGROUND.name,
    images: [{ url: ogImage, width: 1200, height: 675, alt: PLAYGROUND.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description: PLAYGROUND.description,
    images: [ogImage],
  },
  robots: { index: true, follow: true },
};

export default function GuidePage() {
  const published = getPublishedPosts();
  const posts = published.map((p) => toCardPost(p));
  const counts = getCategoryCounts();
  const lastUpdated = getLastUpdated();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: PLAYGROUND.name,
        description: PLAYGROUND.description,
        url: PLAYGROUND.url,
        inLanguage: 'ko-KR',
        isPartOf: { '@type': 'WebSite', name: '메종디아트카페', url: SITE },
        publisher: { '@type': 'Organization', name: PLAYGROUND.publisher, url: SITE },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '메종디아트', item: SITE },
          { '@type': 'ListItem', position: 2, name: PLAYGROUND.shortName, item: PLAYGROUND.url },
        ],
      },
    ],
  };

  return (
    <div className={s.page}>
      <JsonLd data={jsonLd} />
      <div className={s.sheet}>
        <Hub posts={posts} total={published.length} counts={counts} lastUpdated={lastUpdated} />
        <Footer />
      </div>
    </div>
  );
}
