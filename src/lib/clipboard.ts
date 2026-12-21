/** 주소 텍스트를 직접 선택해 길게 눌러 복사할 수 있게 하는 최후 폴백 */
export function selectElementText(el: HTMLElement | null): boolean {
  if (!el || typeof document === 'undefined') return false;
  try {
    const range = document.createRange();
    range.selectNodeContents(el);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    return true;
  } catch {
    return false;
  }
}

/**
 * 동기 document.execCommand('copy') 복사 (프로토타입과 동일).
 * 일부 오래된 모바일 브라우저·웹뷰에서도 바로 동작하는 가장 확실한 경로입니다.
 */
export function copyTextSync(text: string): boolean {
  if (typeof document === 'undefined') return false;
  let ok = false;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-1000px';
  ta.style.left = '0';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  try {
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

/** 동기 복사 → 비동기 clipboard API 순서로 시도 */
export async function copyText(text: string): Promise<boolean> {
  if (copyTextSync(text)) return true;
  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  if (clipboard && typeof clipboard.writeText === 'function') {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
