import { NextResponse } from 'next/server';
import { getPublishedPosts } from '@/data/posts';
import { getBestBoard } from '@/lib/best-board';
import { BEST_LIMIT, EMPTY_COUNTS, formatKstDateTime, scoreOf } from '@/lib/best-ranking';
import { isValidSlug } from '@/lib/playground-events';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** 게시물 하나의 최근 7일 수치 + 순위 (상세 페이지 반응 바 동기화용) */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug') ?? '';
  const published = getPublishedPosts();
  if (!isValidSlug(slug) || !published.some((p) => p.slug === slug)) {
    return NextResponse.json({ ok: false, error: 'unknown_post' }, { status: 404, headers: NO_STORE });
  }

  const board = await getBestBoard(published, { noStore: true });
  const hit = board.items.find((it) => it.slug === slug);
  const counts = hit?.counts ?? EMPTY_COUNTS;

  return NextResponse.json(
    {
      ok: true,
      slug,
      updatedAt: board.updatedAt,
      updatedAtKst: formatKstDateTime(board.updatedAt),
      windowDays: board.windowDays,
      limit: BEST_LIMIT,
      source: board.source,
      counts,
      score: hit?.score ?? scoreOf(counts),
      rank: hit?.rank ?? null,
      inTop50: Boolean(hit),
    },
    { headers: NO_STORE },
  );
}
