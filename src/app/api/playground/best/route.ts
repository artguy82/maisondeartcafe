import { NextResponse } from 'next/server';
import { categoryOf } from '@/data/playground';
import { getPublishedPosts, postPath } from '@/data/posts';
import { getBestBoard } from '@/lib/best-board';
import {
  BEST_FORMULA_LABEL,
  BEST_LIMIT,
  BEST_WINDOW_DAYS,
  BEST_WEIGHTS,
  formatKstDateTime,
} from '@/lib/best-ranking';

/** 최신 집계를 매 요청 시 계산하되, CDN 에서는 1시간 캐시(+10분 stale) */
export const dynamic = 'force-dynamic';

export async function GET() {
  const published = getPublishedPosts();
  const board = await getBestBoard(published, { noStore: true });
  const bySlug = new Map(published.map((p) => [p.slug, p]));

  const items = board.items.flatMap((it) => {
    const p = bySlug.get(it.slug);
    if (!p) return [];
    const cat = categoryOf(p.category);
    return [
      {
        rank: it.rank,
        slug: it.slug,
        title: p.title,
        excerpt: p.excerpt,
        category: p.category,
        categoryLabel: cat.label,
        url: postPath(p),
        cover: p.cover?.src ?? null,
        publishedAt: p.publishedAt ?? null,
        views: it.counts.views,
        likes: it.counts.likes,
        shares: it.counts.shares,
        copies: it.counts.copies,
        score: it.score,
      },
    ];
  });

  return NextResponse.json(
    {
      ok: true,
      updatedAt: board.updatedAt,
      updatedAtKst: formatKstDateTime(board.updatedAt),
      windowDays: BEST_WINDOW_DAYS,
      limit: BEST_LIMIT,
      weights: BEST_WEIGHTS,
      formula: BEST_FORMULA_LABEL,
      source: board.source,
      total: items.length,
      items,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=600',
      },
    },
  );
}
