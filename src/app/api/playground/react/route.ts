import { NextResponse } from 'next/server';
import { getPublishedPosts } from '@/data/posts';
import { isValidSlug, isValidVisitorId, recordReaction } from '@/lib/playground-events';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
const REACTIONS = ['like', 'share', 'copy'] as const;
type Reaction = (typeof REACTIONS)[number];

/**
 * 반응 기록 — 좋아요(토글) · 공유 · 복사
 *  body: { slug, kind: 'like'|'share'|'copy', visitorId, liked?: boolean }
 *  · like: liked true → 추가, false → 취소 (같은 방문자 1회)
 *  · share / copy: 같은 방문자는 최초 1회만 집계
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400, headers: NO_STORE });
  }

  const { slug, kind, visitorId, liked } = (body ?? {}) as {
    slug?: unknown;
    kind?: unknown;
    visitorId?: unknown;
    liked?: unknown;
  };

  const published = new Set(getPublishedPosts().map((p) => p.slug));
  if (!isValidSlug(slug) || !published.has(slug)) {
    return NextResponse.json({ ok: false, error: 'unknown_post' }, { status: 404, headers: NO_STORE });
  }
  if (!isValidVisitorId(visitorId)) {
    return NextResponse.json({ ok: false, error: 'invalid_visitor' }, { status: 400, headers: NO_STORE });
  }
  if (typeof kind !== 'string' || !REACTIONS.includes(kind as Reaction)) {
    return NextResponse.json({ ok: false, error: 'invalid_kind' }, { status: 400, headers: NO_STORE });
  }
  if (kind === 'like' && typeof liked !== 'boolean') {
    return NextResponse.json({ ok: false, error: 'liked_required' }, { status: 400, headers: NO_STORE });
  }

  const outcome = await recordReaction(
    slug,
    kind as Reaction,
    visitorId,
    kind === 'like' ? (liked as boolean) : undefined,
  );

  return NextResponse.json(
    {
      ok: true,
      kind,
      stored: outcome.stored,
      counted: outcome.counted,
      ...(kind === 'like' ? { liked: outcome.liked ?? (liked as boolean) } : {}),
      counts: outcome.counts,
      score: outcome.score,
    },
    { headers: NO_STORE },
  );
}
