/**
 * ──────────────────────────────────────────────────────────────────────────
 *  익명 visitor ID (브라우저 localStorage) — 개인정보 아님
 * ──────────────────────────────────────────────────────────────────────────
 *  · 브라우저가 만든 무작위 UUID/랜덤 문자열입니다. IP·이메일·기기 정보와 무관.
 *  · 서버로 보내면 서버에서 SHA-256 해시로 바꿔 저장합니다(원문 저장 안 함).
 *  · localStorage 를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 빈 문자열을
 *    돌려주고, 서버 집계 없이 기존 localStorage 반응만 동작합니다.
 * ──────────────────────────────────────────────────────────────────────────
 */

export const VISITOR_KEY = 'mda-playground-visitor-v1';
const VISITOR_RE = /^[A-Za-z0-9_-]{16,64}$/;
/** sessionStorage — 같은 탭에서 같은 날 이미 조회를 보냈는지 표시 */
export const VIEWED_PREFIX = 'mda-playground-viewed:';

function makeId(): string {
  const c = typeof crypto !== 'undefined' ? crypto : undefined;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  if (c && typeof c.getRandomValues === 'function') {
    const buf = new Uint8Array(16);
    c.getRandomValues(buf);
    return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function getVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY);
    if (existing && VISITOR_RE.test(existing)) return existing;
    const id = makeId();
    if (VISITOR_RE.test(id)) {
      window.localStorage.setItem(VISITOR_KEY, id);
      return id;
    }
    return '';
  } catch {
    return '';
  }
}
