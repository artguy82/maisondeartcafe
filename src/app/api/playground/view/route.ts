import { NextResponse } from 'next/server';
import { getPublishedPosts } from '@/data/posts';
import { isValidSlug, isValidVisitorId, recordView } from '@/lib/playground-events';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** 조회 기록 — 같은 익명 방문자는 KST 하루 1회만 집계 (F5 중복 방지) */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400, headers: NO_STORE });
  }

  const { slug, visitorId } = (body ?? {}) as { slug?: unknown; visitorId?: unknown };
  const published = new Set(getPublishedPosts().map((p) => p.slug));

  if (!isValidSlug(slug) || !published.has(slug)) {
    return NextResponse.json({ ok: false, error: 'unknown_post' }, { status: 404, headers: NO_STORE });
  }
  if (!isValidVisitorId(visitorId)) {
    return NextResponse.json({ ok: false, error: 'invalid_visitor' }, { status: 400, headers: NO_STORE });
  }

  const outcome = await recordView(slug, visitorId);
  return NextResponse.json(
    {
      ok: true,
      stored: outcome.stored,
      counted: outcome.counted,
      counts: outcome.counts,
      score: outcome.score,
    },
    { headers: NO_STORE },
  );
}
