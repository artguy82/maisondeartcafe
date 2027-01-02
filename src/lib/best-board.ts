/**
 * ──────────────────────────────────────────────────────────────────────────
 *  주간 베스트 게시판 — 서버에서 최근 7일 집계를 읽어 순위를 만든다
 * ──────────────────────────────────────────────────────────────────────────
 *  · 데이터원: Supabase 뷰 `playground_best_7d` (최근 7일 롤링)
 *  · 테이블/키가 없거나 조회가 실패해도 절대 throw 하지 않고
 *    '점수 0 폴백'(발행 게시물을 최신순으로만 나열)으로 200을 유지합니다.
 *  · 이 파일은 서버 컴포넌트·라우트 핸들러에서만 import 하세요.
 * ──────────────────────────────────────────────────────────────────────────
 */
import { getPublishedPosts, type Post } from '@/data/posts';
import { getSupabaseAdmin } from './supabase-admin';
import {
  BEST_LIMIT,
  BEST_WINDOW_DAYS,
  normalizeCounts,
  rankPosts,
  type BestBoard,
  type BestCounts,
} from './best-ranking';

function fallbackBoard(posts: Post[], updatedAt: string): BestBoard {
  return {
    updatedAt,
    windowDays: BEST_WINDOW_DAYS,
    limit: BEST_LIMIT,
    source: 'fallback',
    items: rankPosts(posts, new Map(), BEST_LIMIT),
  };
}

/**
 * 최근 7일 주간 베스트 보드.
 * Supabase 에서 뷰를 읽지 못하면(미연결·테이블 없음·권한 오류 등) 점수 0 폴백.
 * API 라우트처럼 매 요청 최신값이 필요할 때는 { noStore: true } 로 부릅니다.
 */
export async function getBestBoard(
  posts: Post[] = getPublishedPosts(),
  opts: { noStore?: boolean } = {},
): Promise<BestBoard> {
  const updatedAt = new Date().toISOString();
  const admin = getSupabaseAdmin({ noStore: opts.noStore });
  if (!admin) return fallbackBoard(posts, updatedAt);

  try {
    const { data, error } = await admin
      .from('playground_best_7d')
      .select('slug, views_7d, likes_7d, copies_7d, shares_7d, score');

    if (error) throw new Error(error.message);

    const countsBySlug = new Map<string, BestCounts>();
    for (const row of (data ?? []) as Array<Record<string, unknown>>) {
      const slug = typeof row.slug === 'string' ? row.slug : '';
      if (slug) countsBySlug.set(slug, normalizeCounts(row));
    }

    return {
      updatedAt,
      windowDays: BEST_WINDOW_DAYS,
      limit: BEST_LIMIT,
      source: 'supabase',
      items: rankPosts(posts, countsBySlug, BEST_LIMIT),
    };
  } catch (err) {
    console.warn(
      '[playground-best] Supabase 집계 조회 실패 — 점수 0 폴백으로 계속:',
      err instanceof Error ? err.message : String(err),
    );
    return fallbackBoard(posts, updatedAt);
  }
}
