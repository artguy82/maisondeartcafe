/**
 * ──────────────────────────────────────────────────────────────────────────
 *  메종디아트의 「AI 상상 놀이터」 (/guide) — 사이트 상수·카테고리
 * ──────────────────────────────────────────────────────────────────────────
 *  · 사이트 이름·소개·주소는 이 파일 한 곳에서 관리합니다.
 *  · 카테고리 추가·이름 변경·순서 변경도 CATEGORIES 배열 하나만 고치면
 *    헤더 내비 · 카테고리 필터 · 카드 배지 · 사이트맵 · RSS 에 모두 반영됩니다.
 *  · 수치(좋아요·공유·클립보드 저장)는 지어내지 않습니다.
 *    실제 기록(localStorage)만 표시하며, 처음에는 모두 0 입니다.
 * ──────────────────────────────────────────────────────────────────────────
 */

export const SITE = 'https://maisondeartcafe.kr';

export const PLAYGROUND = {
  /** 사이트 이름 (전체) */
  name: '메종디아트의 「AI 상상 놀이터」',
  /** 워드마크 위 작은 줄 */
  brandKicker: '메종디아트의',
  /** 짧은 이름 (헤더 워드마크·빵글·구조화 데이터) */
  shortName: 'AI 상상 놀이터',
  /** 검색·공유 제목에 붙는 설명 */
  tagline: 'AI 도구·스킬, 콘텐츠 제작, 부업과 자동화 정보를 알기 쉽게 정리합니다.',
  /** 사이트 소개 (80~150자) */
  description:
    'AI 도구와 스킬, 콘텐츠 제작, 1인 사업의 부업·업무 자동화 이야기를 1인 사업자와 크리에이터가 바로 따라 할 수 있게 정리하는 메종디아트의 정보 미디어입니다.',
  /** 작성 주체 */
  author: '메종디아트 편집부',
  publisher: '메종디아트',
  email: 'artguy82@naver.com',
  url: `${SITE}/guide`,
} as const;

export type CategoryIconName = 'sparkles' | 'play' | 'coins' | 'bolt' | 'all';

export type PlaygroundCategory = {
  id: string;
  label: string;
  /** 필터 칩 아이콘 원형 그라데이션 (밝은 쪽 → 진한 쪽) */
  g1: string;
  g2: string;
  /** 흰 배경 위 글자로 쓸 때 대비 4.5:1 이상인 진한 색 */
  text: string;
  icon: CategoryIconName;
};

export const CATEGORIES: PlaygroundCategory[] = [
  { id: 'ai-skill', label: 'AI 도구·스킬', g1: '#a78bfa', g2: '#7c3aed', text: '#5b21b6', icon: 'sparkles' },
  { id: 'reels', label: 'AI 콘텐츠', g1: '#f472b6', g2: '#be185d', text: '#9d174d', icon: 'play' },
  { id: 'cafe', label: '부업·수익화', g1: '#fbbf24', g2: '#b45309', text: '#92400e', icon: 'coins' },
  { id: 'automation', label: '자동화·활용', g1: '#2dd4bf', g2: '#0f766e', text: '#0f5f59', icon: 'bolt' },
];

export const ALL_CATEGORY: PlaygroundCategory = {
  id: '',
  label: '전체',
  g1: '#f472b6',
  g2: '#6d28d9',
  text: '#4c1d95',
  icon: 'all',
};

export function categoryOf(id: string): PlaygroundCategory {
  return CATEGORIES.find((c) => c.id === id) ?? { ...ALL_CATEGORY, id, label: id };
}
