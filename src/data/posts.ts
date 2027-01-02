/**
 * ──────────────────────────────────────────────────────────────────────────
 *  「AI 상상 놀이터」 게시물 레지스트리
 * ──────────────────────────────────────────────────────────────────────────
 *  · 기존 DM 가이드 허브의 src/data/guides.ts 를 버리지 않고 그대로 이어받아
 *    게시물(Post)로 확장합니다. 새 글은 EXTRA 배열에 추가하세요.
 *  · 카드·목록·사이트맵·RSS·검색은 모두 이 레지스트리에서 실제로 계산합니다.
 *  · 가짜 글로 개수를 채우지 않습니다. status:'planned' 글은 목록에 넣지 않습니다.
 *  · 좋아요·공유·클립보드 저장 수치는 게시물 데이터에 두지 않습니다
 *    (브라우저 localStorage 에 실제로 기록된 값만 카드에 표시).
 * ──────────────────────────────────────────────────────────────────────────
 */
import type { BestCounts } from '@/lib/best-ranking';
import { GUIDES } from './guides';
import { CATEGORIES, categoryOf } from './playground';

export type PostBlock =
  | { type: 'h2'; text: string; id: string }
  | { type: 'h3'; text: string }
  | { type: 'p'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'callout'; title?: string; text: string }
  | { type: 'copy'; label?: string; text: string }
  | { type: 'quote'; text: string; cite?: string }
  | { type: 'table'; head: string[]; rows: string[][] };

export type PostStatus = 'published' | 'draft' | 'planned';

export type PostCover = { src: string; alt: string; width: number; height: number };

export type Post = {
  slug: string;
  status: PostStatus;
  title: string;
  /** 카드 2줄 설명 · 검색 색인에 포함 */
  excerpt: string;
  category: string;
  /** 카드에 보여 줄 짧은 태그 (최대 2개 노출) */
  tags?: string[];
  /** 검색 색인에만 쓰는 키워드 (제목·요약에 없는 동의어 포함) */
  keywords?: string[];
  cover?: PostCover;
  publishedAt?: string;
  updatedAt?: string;
  readMinutes?: number;
  /** 편집자 추천 → BEST 라벨 */
  featured?: boolean;
  /** 추천 글 노출 순서 */
  bestRank?: number;
  /** 버전 표기 (예: v1.6.0) */
  version?: string;
  source?: { label: string; url: string };
  /** 전용 페이지가 있으면 그 주소 */
  href?: string;
  /** 상세 페이지(/guide/[slug]) 본문 블록 */
  body?: PostBlock[];
};

export type PostBadge = { kind: 'new' | 'updated' | 'best'; label: string; sr: string };
/** 카드에 함께 넘기는 주간 베스트 수치 (최근 7일) */
export type CardStats = BestCounts & { score: number; rank: number };
export type CardPost = Post & { badges: PostBadge[]; categoryLabel: string; stats?: CardStats };

/** '신규'·'업데이트' 라벨이 유지되는 기간(일) */
export const NEW_WINDOW_DAYS = 14;

/** 게시물별 대표 이미지와 카드 태그 (자체 제작 자산만) */
const CARD_META: Record<string, { cover?: PostCover; tags?: string[] }> = {
  'awesome-pickle': {
    cover: {
      src: '/images/playground/awesome-pickle-cover.webp',
      alt: '노트북을 쓰는 초록 피클 캐릭터와 레시피 카드 — 어썸피클 한국어 가이드 대표 이미지',
      width: 1344,
      height: 756,
    },
    tags: ['레시피 16종', '프롬프트', '무료'],
  },
};

export const POSTS: Post[] = [
  ...GUIDES.map((g): Post => {
    const meta = CARD_META[g.id] ?? {};
    return {
      slug: g.id,
      status: g.status,
      title: g.title,
      excerpt: g.summary,
      category: g.category,
      tags: meta.tags,
      keywords: [...(g.triggerKeywords ?? []), ...g.searchKeywords],
      cover: meta.cover,
      publishedAt: g.publishedAt,
      updatedAt: g.updatedAt,
      readMinutes: g.readMinutes,
      featured: g.featured,
      version: g.version,
      source: g.sourceUrl ? { label: g.sourceLabel ?? g.sourceUrl, url: g.sourceUrl } : undefined,
      href: g.href,
    };
  }),
  // 새 글은 여기에 추가합니다. (status:'published' + body 가 있으면 /guide/<slug> 상세 페이지가 생깁니다)
];

export function postPath(p: Pick<Post, 'slug' | 'href'>): string {
  return p.href ?? `/guide/${p.slug}`;
}

export function getPublishedPosts(posts: Post[] = POSTS): Post[] {
  return posts
    .filter((p) => p.status === 'published')
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

export function getFeaturedPosts(posts: Post[] = POSTS): Post[] {
  return getPublishedPosts(posts)
    .filter((p) => p.featured)
    .sort((a, b) => (a.bestRank ?? 0) - (b.bestRank ?? 0) || (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

export function getPostBySlug(slug: string, posts: Post[] = POSTS): Post | undefined {
  return posts.find((p) => p.slug === slug);
}

export function getRelatedPosts(post: Post, n = 3): Post[] {
  return getPublishedPosts()
    .filter((p) => p.slug !== post.slug)
    .sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category))
    .slice(0, n);
}

/** 카테고리별 발행 게시물 수 (전체 포함) — 실제 개수만 */
export function getCategoryCounts(posts: Post[] = POSTS): { id: string; label: string; count: number; all?: boolean }[] {
  const published = getPublishedPosts(posts);
  return [
    { id: '', label: '전체', count: published.length, all: true },
    ...CATEGORIES.map((c) => ({
      id: c.id,
      label: c.label,
      count: published.filter((p) => p.category === c.id).length,
    })),
  ];
}

/** 발행 게시물 중 가장 최근 수정·발행일 */
export function getLastUpdated(posts: Post[] = POSTS): string | undefined {
  const dates = getPublishedPosts(posts)
    .map((p) => p.updatedAt ?? p.publishedAt)
    .filter((d): d is string => Boolean(d))
    .sort();
  return dates[dates.length - 1];
}

function kstToday(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function withinDays(date: string | undefined, days: number, today: string): boolean {
  if (!date) return false;
  const diff = Date.parse(`${today}T00:00:00+09:00`) - Date.parse(`${date}T00:00:00+09:00`);
  return diff >= 0 && diff <= (days - 1) * 86400000;
}

/**
 * 카드 라벨 — 최대 2개 (NEW/업데이트 + BEST)
 *  · BEST 는 주간 베스트 TOP 50 자동 순위로 결정합니다(호출부가 isBest 전달).
 *  · isBest 를 넘기지 않은 곳(폴백·관련 글 등)에서만 예전처럼 편집자 추천(featured)을 사용.
 */
export function badgesOf(p: Post, today: string = kstToday(), isBest?: boolean): PostBadge[] {
  const badges: PostBadge[] = [];
  if (withinDays(p.publishedAt, NEW_WINDOW_DAYS, today)) {
    badges.push({ kind: 'new', label: 'NEW', sr: `최근 ${NEW_WINDOW_DAYS}일 안에 공개한 글` });
  } else if (withinDays(p.updatedAt, NEW_WINDOW_DAYS, today) && p.updatedAt !== p.publishedAt) {
    badges.push({ kind: 'updated', label: '업데이트', sr: `최근 ${NEW_WINDOW_DAYS}일 안에 업데이트한 글` });
  }
  const best = typeof isBest === 'boolean' ? isBest : Boolean(p.featured);
  if (best) badges.push({ kind: 'best', label: 'BEST', sr: '주간 베스트 TOP 50 (최근 7일 반응 점수)' });
  return badges.slice(0, 2);
}

export function toCardPost(
  p: Post,
  today?: string,
  opts?: { best?: boolean; stats?: CardStats },
): CardPost {
  return {
    ...p,
    badges: badgesOf(p, today, opts?.best),
    categoryLabel: categoryOf(p.category).label,
    ...(opts?.stats ? { stats: opts.stats } : {}),
  };
}

/** 검색 색인 — 제목 · 요약(본문요약) · 태그 · 키워드 · 카테고리 · 본문 글자 */
export function searchIndex(p: Post): string {
  const bodyText = (p.body ?? [])
    .map((b) => {
      switch (b.type) {
        case 'list':
          return b.items.join(' ');
        case 'table':
          return [...b.head, ...b.rows.flat()].join(' ');
        default:
          return b.text;
      }
    })
    .join(' ');
  return [p.title, p.excerpt, ...(p.tags ?? []), ...(p.keywords ?? []), categoryOf(p.category).label, bodyText].join(' ');
}

/** 대소문자·공백·하이픈 무시 부분일치 */
export function normalizeQuery(v: string): string {
  return v.toLowerCase().replace(/[\s\-_·.,/]+/g, '');
}

export function matchesQuery(p: Post, q: string, index?: string): boolean {
  const needle = normalizeQuery(q);
  if (!needle) return true;
  return normalizeQuery(index ?? searchIndex(p)).includes(needle);
}
