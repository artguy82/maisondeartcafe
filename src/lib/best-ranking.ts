/**
 * ──────────────────────────────────────────────────────────────────────────
 *  「AI 상상 놀이터」 주간 베스트 — 순수 계산 (서버·클라이언트 공용)
 * ──────────────────────────────────────────────────────────────────────────
 *  · 최근 7일 롤링 기준
 *  · score = views × 0.2 + likes × 2 + copies × 3 + shares × 5
 *  · 동점 처리: shares DESC → copies DESC → likes DESC → views DESC → publishedAt DESC
 *  · 발행 게시물만 순위에 넣습니다(가짜 글·가짜 순위 없음).
 * ──────────────────────────────────────────────────────────────────────────
 */

export const BEST_WINDOW_DAYS = 7;
export const BEST_LIMIT = 50;
export const BEST_TOP_PREVIEW = 5;
export const BEST_WEIGHTS = { views: 0.2, likes: 2, copies: 3, shares: 5 } as const;
/** 화면 부제로 쓰는 공식 요약 */
export const BEST_FORMULA_LABEL = '공유×5 · 복사×3 · 좋아요×2 · 조회×0.2';

export type BestCounts = { views: number; likes: number; shares: number; copies: number };

export type BestRank = {
  rank: number;
  slug: string;
  counts: BestCounts;
  score: number;
  publishedAt?: string;
};

export type BestBoard = {
  /** 순위를 계산한 시각 (ISO 8601) — 화면에 KST 로 표시 */
  updatedAt: string;
  windowDays: number;
  limit: number;
  /** supabase = 최근 7일 실집계 · fallback = DB 미연결/조회 실패 시 점수 0 폴백 */
  source: 'supabase' | 'fallback';
  items: BestRank[];
};

export const EMPTY_COUNTS: BestCounts = { views: 0, likes: 0, shares: 0, copies: 0 };

function safeInt(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** DB 컬럼(views_7d 등)이나 API 응답을 안전한 정수 카운트로 정규화 */
export function normalizeCounts(raw: Record<string, unknown> | null | undefined): BestCounts {
  if (!raw) return EMPTY_COUNTS;
  return {
    views: safeInt(raw.views ?? raw.views_7d),
    likes: safeInt(raw.likes ?? raw.likes_7d),
    shares: safeInt(raw.shares ?? raw.shares_7d),
    copies: safeInt(raw.copies ?? raw.copies_7d),
  };
}

/** 점수를 0.1 단위 정수(tenths)로 계산 — 부동소수 오차 없이 비교하기 위함 */
export function scoreTenths(c: BestCounts): number {
  return safeInt(c.views) * 2 + safeInt(c.likes) * 20 + safeInt(c.copies) * 30 + safeInt(c.shares) * 50;
}

/** score = views×0.2 + likes×2 + copies×3 + shares×5 (소수점 1자리) */
export function scoreOf(c: BestCounts): number {
  return scoreTenths(c) / 10;
}

/**
 * 정렬 비교자 (높은 순위가 앞)
 * score DESC → shares DESC → copies DESC → likes DESC → views DESC → publishedAt DESC → slug ASC
 */
export function compareBest(
  a: { counts: BestCounts; publishedAt?: string; slug: string },
  b: { counts: BestCounts; publishedAt?: string; slug: string },
): number {
  return (
    scoreTenths(b.counts) - scoreTenths(a.counts) ||
    safeInt(b.counts.shares) - safeInt(a.counts.shares) ||
    safeInt(b.counts.copies) - safeInt(a.counts.copies) ||
    safeInt(b.counts.likes) - safeInt(a.counts.likes) ||
    safeInt(b.counts.views) - safeInt(a.counts.views) ||
    (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '') ||
    a.slug.localeCompare(b.slug)
  );
}

/**
 * 발행 게시물 + 7일 카운트 → 순위(1..limit).
 * 이벤트가 없는 게시물도 실제 발행 글이면 0점으로 순위에 포함합니다(최신순 동점 처리).
 */
export function rankPosts<T extends { slug: string; publishedAt?: string }>(
  posts: T[],
  countsBySlug: Map<string, BestCounts> | Record<string, BestCounts> = new Map(),
  limit: number = BEST_LIMIT,
): BestRank[] {
  const get = (slug: string): BestCounts =>
    countsBySlug instanceof Map ? countsBySlug.get(slug) ?? EMPTY_COUNTS : countsBySlug[slug] ?? EMPTY_COUNTS;

  const rows = posts.map((p) => {
    const counts = get(p.slug);
    return { slug: p.slug, publishedAt: p.publishedAt, counts, score: scoreOf(counts) };
  });
  rows.sort(compareBest);
  return rows.slice(0, limit).map((r, i) => ({ ...r, rank: i + 1 }));
}

export function rankMapOf(board: BestBoard): Map<string, BestRank> {
  return new Map(board.items.map((item) => [item.slug, item]));
}

/** ISO 시각 → KST 'YYYY.MM.DD HH:mm' (서버·브라우저 동일 결과, 하이드레이션 불일치 없음) */
export function formatKstDateTime(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '';
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${k.getUTCFullYear()}.${p(k.getUTCMonth() + 1)}.${p(k.getUTCDate())} ${p(k.getUTCHours())}:${p(k.getUTCMinutes())}`;
}

/** KST 기준 하루 버킷 'YYYY-MM-DD' — view 중복 방지에 사용 */
export function kstDayBucket(value: string | Date = new Date()): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
