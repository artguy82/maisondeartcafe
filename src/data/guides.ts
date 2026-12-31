/**
 * ──────────────────────────────────────────────────────────────────────────
 *  DM 가이드 허브 (/guide) — 가이드 레지스트리
 * ──────────────────────────────────────────────────────────────────────────
 *  새 가이드를 추가할 때 고치는 곳은 이 파일 하나입니다.
 *   1) GUIDE_CATEGORIES — 필터 칩에 쓸 카테고리(순서 그대로 노출)
 *   2) GUIDES           — 가이드 카드 목록
 *
 *  ⚠️ 원칙: 실제로 없는 수치(조회수·별점·댓글 수)는 여기에 적지 않습니다.
 *     · 별점·댓글·저장은 방문자 브라우저(localStorage)에만 실제로 쌓입니다.
 *     · '신규' 배지 = publishedAt 후 NEW_WINDOW_DAYS(14일) 이내 (오늘 날짜 기준 자동)
 *     · '인기' 배지 = 이 기기의 실제 반응(별점·댓글·저장)이 ACTIVITY_POPULAR_THRESHOLD 이상일 때만 자동
 *     · '업데이트' 배지 = 최초 공개일 이후에 새 버전이 최근 NEW_WINDOW_DAYS 안에 올라왔을 때 자동
 *     · '추천' 배지 = 운영자(편집자)가 featured: true 로 직접 고른 가이드
 *     · '준비 중' 카드 = status: 'planned' (href 없음, CTA 비활성)
 * ──────────────────────────────────────────────────────────────────────────
 */

export type GuideCategoryId = 'ai-skill' | 'reels' | 'cafe' | 'automation';

export type GuideCategory = {
  id: GuideCategoryId;
  label: string;
  emoji: string;
};

export const GUIDE_CATEGORIES: GuideCategory[] = [
  { id: 'ai-skill', label: 'AI 비서·스킬', emoji: '🥒' },
  { id: 'reels', label: '릴스·콘텐츠', emoji: '🎬' },
  { id: 'cafe', label: '카페·부업', emoji: '☕' },
  { id: 'automation', label: '자동화·도구', emoji: '⚙️' },
];

export type GuideVersion = {
  /** 표시용 버전 (예: 'v1.6.0') */
  version: string;
  /** 해당 버전이 기준이 된 날짜 (YYYY-MM-DD) */
  date: string;
  /** 이 버전에서 바뀐 점 한 줄 */
  note: string;
};

export type Guide = {
  /** 카드 DOM id · localStorage 키로도 쓰는 고유 슬러그 */
  id: string;
  status: 'published' | 'planned';
  title: string;
  /** 카드 제목 옆 버전 배지 (최신 버전) */
  version?: string;
  /** 최초 공개일 (YYYY-MM-DD) */
  publishedAt?: string;
  /** 마지막 업데이트일 (YYYY-MM-DD) */
  updatedAt?: string;
  category: GuideCategoryId;
  /** 읽는 데 걸리는 대략의 시간(분) — 공개 가이드만 */
  readMinutes?: number;
  /** 카드에 보여 줄 2~3줄 소개 */
  summary: string;
  /** 댓글 DM을 받기 위한 인스타 댓글 키워드 (예: '피클') */
  triggerKeywords?: string[];
  /** 검색에 걸리는 키워드 (제목·소개에 없는 동의어 포함) */
  searchKeywords: string[];
  /** 운영자 추천 표시 */
  featured?: boolean;
  /** 공개 가이드의 실제 페이지 경로 */
  href?: string;
  /** 원문·출처 링크 (있으면 카드 버전 기록 아래에 표시) */
  sourceUrl?: string;
  sourceLabel?: string;
  /** 버전 기록 (최신순) */
  versions?: GuideVersion[];
};

/** '신규'·'업데이트' 배지가 유지되는 기간(일) */
export const NEW_WINDOW_DAYS = 14;

/** 이 기기의 실제 반응(별점 1 + 댓글 2 + 저장 1)이 이 값 이상이면 '인기' 배지 */
export const ACTIVITY_POPULAR_THRESHOLD = 3;

export const GUIDES: Guide[] = [
  {
    id: 'awesome-pickle',
    status: 'published',
    title: '어썸피클 한국어 가이드',
    version: 'v1.6.0',
    publishedAt: '2026-12-31',
    updatedAt: '2026-12-31',
    category: 'ai-skill',
    readMinutes: 6,
    summary:
      '피클이 혼자 일하게 하는 무료 레시피 16종을 한국어로 정리했어요. 놓친 돈 찾기부터 미뤄 둔 전화, 메일 요약까지 복사 한 번으로 붙여넣고, 먼저 넣어 둘 안전 5줄까지 함께 세팅합니다.',
    triggerKeywords: ['피클'],
    searchKeywords: [
      '어썸피클',
      'awesome-pickle',
      'awesome pickle',
      '피클',
      '레시피',
      '무료',
      '프롬프트',
      '안전 5줄',
      '스킬',
      '생활 자동화',
      '깃허브',
      'GitHub',
      'DM',
    ],
    featured: true,
    href: '/guide/awesome-pickle',
    sourceUrl: 'https://github.com/beamonic/awesome-pickle',
    sourceLabel: '원문 GitHub · beamonic/awesome-pickle',
    versions: [
      {
        version: 'v1.6.0',
        date: '2026-12-31',
        note: '원문 v1.6.0 반영 — 안전 5줄 4번(전화·문자·메시지·이메일도 예약·문의라면 먼저 승인) 개정, 레시피 16편에 실행 범위·주의 사례 표시',
      },
      {
        version: 'v1.5.1',
        date: '2026-12-05',
        note: '한국어 가이드를 처음 공개(2026-12-30)할 때 기준으로 삼은 원문 태그',
      },
    ],
  },
  {
    id: 'ai-reels-analysis',
    status: 'planned',
    title: 'AI 릴스 역설계·분석 스킬 모음',
    category: 'reels',
    summary:
      '잘 터진 릴스를 뜯어보는 순서를 정리할 예정이에요. 첫 3초 훅·장면 전환·카피를 관찰 항목으로 바꿔 우리 계정 기획에 바로 옮기는 방법을 다룹니다.',
    searchKeywords: ['릴스', '레퍼런스', '분석', '역설계', '영상', '콘텐츠', '기획', '카피', '훅', '인스타'],
  },
  {
    id: 'instagram-auto-dm-guide',
    status: 'planned',
    title: '인스타 댓글→자동 DM 자체 구축 가이드',
    category: 'automation',
    summary:
      '댓글에 키워드를 남기면 자동으로 DM이 가는 구조를 직접 만드는 순서를 준비 중이에요. Meta 개발자 앱·웹훅·Supabase·Vercel을 무료 한도 안에서 세팅하는 과정을 담습니다.',
    searchKeywords: ['인스타', '자동 DM', '댓글', '자동화', 'Meta', '웹훅', 'webhook', 'Supabase', 'Vercel', '도구'],
  },
];

export const CATEGORY_BY_ID: Record<GuideCategoryId, GuideCategory> = GUIDE_CATEGORIES.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<GuideCategoryId, GuideCategory>,
);

/** 헤더 통계 — 전부 이 레지스트리에서 실제로 계산 */
export function getGuideStats(guides: Guide[] = GUIDES) {
  const published = guides.filter((g) => g.status === 'published');
  const planned = guides.filter((g) => g.status === 'planned');
  const versionCount = published.reduce((n, g) => n + (g.versions?.length ?? 0), 0);
  return {
    total: guides.length,
    published: published.length,
    planned: planned.length,
    versionCount,
  };
}
