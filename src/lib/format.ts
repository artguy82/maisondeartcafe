/** '매주 화요일' → '화요일 휴무' (히어로 요약 칩용) */
export function formatClosedChip(closedDay: string): string {
  const day = closedDay.replace(/^매주\s*/, '').replace(/\s*휴무$/, '').trim();
  return day ? `${day} 휴무` : '화요일 휴무';
}

/** '09:30~17:00' → '09:30 ~ 17:00' */
export function formatHoursRange(hours: string): string {
  return hours.replace(/\s*~\s*/g, ' ~ ');
}

/** 받침 유무에 따라 '을/를' 조사 붙이기 (한글 음절이 아니면 '을' 생략) */
export function withObjectParticle(word: string): string {
  const trimmed = word.trim();
  if (!trimmed) return '';
  const code = trimmed.charCodeAt(trimmed.length - 1);
  const isHangul = code >= 0xac00 && code <= 0xd7a3;
  if (!isHangul) return trimmed;
  const hasBatchim = (code - 0xac00) % 28 !== 0;
  return trimmed + (hasBatchim ? '을' : '를');
}

/** drawing_note('… · 예약 마감 17:00')에서 마감 시각만 뽑기 */
export function extractClosingTime(note: string): string {
  const match = note.match(/\d{1,2}:\d{2}/);
  return match ? match[0] : '17:00';
}

/** Supabase 오류를 관리자 화면에서 읽기 쉬운 한국어로 */
export function describeSupabaseError(err: unknown): string {
  let message = '';
  let code = '';
  if (err && typeof err === 'object') {
    const e = err as { message?: unknown; code?: unknown };
    if (typeof e.message === 'string') message = e.message;
    if (typeof e.code === 'string') code = e.code;
  } else if (typeof err === 'string') {
    message = err;
  }

  if (message === 'UPDATE_BLOCKED_OR_MISSING') {
    return '저장하지 못했어요. 로그인한 이메일이 Supabase RLS에 설정한 사장님 이메일(OWNER_EMAIL)과 같은지, 해당 항목이 아직 있는지 확인해 주세요.';
  }
  if (code === '42501' || /row-level security/i.test(message)) {
    return '권한이 없어 저장하지 못했어요. 로그인한 이메일이 Supabase RLS에 설정한 사장님 이메일(OWNER_EMAIL)과 같은지 확인해 주세요.';
  }
  if (code === '23514' || /violates check constraint/i.test(message)) {
    return '입력값이 허용 범위를 벗어났어요. 제목(1~120자)과 카테고리·그룹 조합을 확인해 주세요.';
  }
  if (/Failed to fetch|NetworkError|fetch failed|Load failed/i.test(message)) {
    return '서버에 연결하지 못했어요. 인터넷 연결과 Supabase URL·anon 키 설정을 확인해 주세요.';
  }
  if (/JWT|not authenticated|Auth session missing/i.test(message)) {
    return '로그인 세션이 만료되었어요. 다시 로그인해 주세요.';
  }
  return message || '알 수 없는 오류가 발생했어요. 잠시 후 다시 시도해 주세요.';
}
