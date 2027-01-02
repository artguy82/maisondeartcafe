import type { Metadata } from 'next';
import Hub from '@/components/playground/Hub';
import { Footer, JsonLd } from '@/components/playground/parts';
import s from '@/components/playground/playground.module.css';
import { PLAYGROUND, SITE } from '@/data/playground';
import { getCategoryCounts, getLastUpdated, getPublishedPosts, toCardPost } from '@/data/posts';
import { getBestBoard } from '@/lib/best-board';
import { rankMapOf } from '@/lib/best-ranking';

/**
 * 주간 베스트(최근 7일 · 매시간 갱신)와 NEW/업데이트 라벨이 시간에 따라 바뀌므로
 * 1시간(3600초) 주기로 재생성합니다.
 */
export const revalidate = 3600;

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

export default async function GuidePage() {
  const published = getPublishedPosts();
  const board = await getBestBoard(published);
  const ranks = rankMapOf(board);

  // 카드마다 주간 베스트 순위·수치와 BEST 라벨(자동)을 붙입니다.
  // Supabase 미연결 폴백(source='fallback')에서만 예전 featured 로 BEST 를 유지합니다.
  const posts = published.map((p) => {
    const hit = ranks.get(p.slug);
    const stats = hit
      ? { ...hit.counts, score: hit.score, rank: hit.rank }
      : { views: 0, likes: 0, shares: 0, copies: 0, score: 0, rank: 0 };
    const best = board.source === 'supabase' ? Boolean(hit) : Boolean(p.featured);
    return toCardPost(p, undefined, { best, stats });
  });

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
        <Hub
          posts={posts}
          total={published.length}
          counts={counts}
          lastUpdated={lastUpdated}
          bestBoard={board}
        />
        <Footer />
      </div>
    </div>
  );
}
