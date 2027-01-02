/**
 * ──────────────────────────────────────────────────────────────────────────
 *  「AI 상상 놀이터」 (/guide) 광고 설정 — 구글 애드센스 슬롯 확장 포인트
 * ──────────────────────────────────────────────────────────────────────────
 *  지금은 enabled = false 라서 광고 영역이 DOM에 아예 그려지지 않습니다.
 *  (빈 자리·회색 박스·"광고" 라벨도 화면에 나오지 않음)
 *
 *  ▶ 애드센스 승인 후 켜는 법 (1줄 스위치)
 *     1) 아래 enabled 를 true 로 바꿉니다.
 *     2) client 에 애드센스 게시자 ID('ca-pub-…'), 슬롯별 광고 단위 ID를 넣습니다.
 *        (인피드 'fluid' 레이아웃을 쓰면 feedLayoutKey 도 함께 — 예: '-fb+5w+4e-db+86')
 *     3) 커밋·푸시하면 top / bestBottom / inFeed(카드 everyNCards개마다) / articleMid / articleBottom 에
 *        광고가 끼어듭니다.
 *     4) ⚠️ /privacy 제11조가 "광고·분석 목적의 쿠키를 사용하지 않습니다"라고 적힌 심사 등록본입니다.
 *        스위치를 켜는 날 대표님 확인 후 방침(국문·영문)·동의 배너(CMP)·ads.txt 를 함께 준비해야 합니다.
 * ──────────────────────────────────────────────────────────────────────────
 */

export type AdSlotKey = 'top' | 'bestBottom' | 'inFeed' | 'articleMid' | 'articleBottom';

export const AD_CONFIG = {
  /** 1줄 스위치 — false 인 동안에는 광고 코드·스크립트·자리 모두 렌더되지 않음 */
  enabled: false,
  /** 애드센스 게시자 ID (예: 'ca-pub-1234567890123456') */
  client: '',
  /** 인피드 광고 단위 ID (숫자) */
  feedSlot: '',
  /** 인피드 fluid 레이아웃 키 (auto/display 광고면 빈 문자열) */
  feedLayoutKey: '',
  /** 인피드 외 슬롯별 광고 단위 ID */
  slots: { top: '', bestBottom: '', articleMid: '', articleBottom: '' },
  /** 카드 몇 개마다 인피드 광고를 끼울지 */
  everyNCards: 6,
} as const;

/** 슬롯에 배정된 광고 단위 ID (인피드는 feedSlot) */
export function slotUnit(slot: AdSlotKey): string {
  return slot === 'inFeed' ? AD_CONFIG.feedSlot : AD_CONFIG.slots[slot];
}

/** 그 슬롯을 실제로 그려도 되는 상태인지 (스위치 ON + 게시자 ID + 단위 ID) */
export function isSlotReady(slot: AdSlotKey): boolean {
  return Boolean(AD_CONFIG.enabled && AD_CONFIG.client && slotUnit(slot));
}

/** 인피드 광고 준비 여부 (기존 호출부 호환) */
export function isFeedAdsReady(): boolean {
  return isSlotReady('inFeed');
}
