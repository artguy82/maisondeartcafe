/**
 * ──────────────────────────────────────────────────────────────────────────
 *  「AI 상상 놀이터」 반응 기록 — 이 브라우저(localStorage)에만 저장
 * ──────────────────────────────────────────────────────────────────────────
 *  · 좋아요: 누르면 1, 다시 누르면 0 (토글)
 *  · 공유: 공유(또는 공유 링크 복사)가 실제로 끝날 때마다 +1
 *  · 클립보드 저장: 링크가 실제로 클립보드에 복사될 때마다 +1
 *  · 서버로 보내지 않으며 이메일·IP·이름 같은 개인정보를 담지 않습니다.
 *  · 상세 페이지(/guide/awesome-pickle 등)에서 기록하면
 *    메인 카드(/guide)의 통계 수치에 그대로 반영됩니다.
 * ──────────────────────────────────────────────────────────────────────────
 */

export type ReactionState = { liked: boolean; shares: number; copies: number };
export type ReactionMap = Record<string, ReactionState>;

export const REACTION_KEY = 'mda-playground-reactions-v1';
export const REACTION_EVENT = 'mda-playground-reactions';

export const EMPTY_REACTION: ReactionState = { liked: false, shares: 0, copies: 0 };

function safeInt(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}

function sanitize(raw: unknown): ReactionState {
  const r = (raw ?? {}) as Partial<ReactionState>;
  return { liked: Boolean(r.liked), shares: safeInt(r.shares), copies: safeInt(r.copies) };
}

export function readReactions(): ReactionMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(REACTION_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: ReactionMap = {};
    for (const [slug, value] of Object.entries(parsed)) out[slug] = sanitize(value);
    return out;
  } catch {
    return {};
  }
}

export function readReaction(slug: string): ReactionState {
  return readReactions()[slug] ?? EMPTY_REACTION;
}

function writeReaction(slug: string, next: ReactionState): ReactionState {
  if (typeof window === 'undefined') return next;
  const map = readReactions();
  map[slug] = next;
  try {
    window.localStorage.setItem(REACTION_KEY, JSON.stringify(map));
  } catch {
    /* 저장 공간이 막힌 환경(사생활 보호 모드 등)에서는 조용히 넘어감 */
  }
  window.dispatchEvent(new CustomEvent(REACTION_EVENT, { detail: map }));
  return next;
}

export function toggleLike(slug: string): ReactionState {
  const cur = readReaction(slug);
  return writeReaction(slug, { ...cur, liked: !cur.liked });
}

export function addShare(slug: string): ReactionState {
  const cur = readReaction(slug);
  return writeReaction(slug, { ...cur, shares: cur.shares + 1 });
}

export function addCopy(slug: string): ReactionState {
  const cur = readReaction(slug);
  return writeReaction(slug, { ...cur, copies: cur.copies + 1 });
}

/** 좋아요 수 = 내가 눌렀으면 1 (이 브라우저의 실제 상태) */
export function likesOf(r: ReactionState): number {
  return r.liked ? 1 : 0;
}

/** 다른 탭·같은 탭 저장 변경을 모두 구독 */
export function subscribeReactions(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === REACTION_KEY) onChange();
  };
  const onCustom = () => onChange();
  const onFocus = () => onChange();
  const onVisible = () => {
    if (document.visibilityState === 'visible') onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(REACTION_EVENT, onCustom);
  window.addEventListener('focus', onFocus);
  window.addEventListener('pageshow', onFocus);
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(REACTION_EVENT, onCustom);
    window.removeEventListener('focus', onFocus);
    window.removeEventListener('pageshow', onFocus);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

/** 1,234 → 1.2K (참고 사이트 통계 표기와 같은 축약) */
export function formatCount(n: number): string {
  if (n >= 10000) return `${Math.floor(n / 1000)}K`;
  if (n >= 1000) return `${(Math.floor(n / 100) / 10).toFixed(1)}K`;
  return String(n);
}
