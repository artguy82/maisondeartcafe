/**
 * ──────────────────────────────────────────────────────────────────────────
 *  DM 가이드 허브 광고 설정 (/guide) — 구글 애드센스 인피드 확장 포인트
 * ──────────────────────────────────────────────────────────────────────────
 *  지금은 enabled = false 라서 광고 영역이 DOM에 아예 그려지지 않습니다.
 *  (빈 자리·회색 박스·"광고" 라벨도 화면에 나오지 않음)
 *
 *  ▶ 애드센스 승인 후 켜는 법 (1줄 스위치)
 *     1) 아래 enabled 를 true 로 바꿉니다.
 *     2) client 에 애드센스 게시자 ID('ca-pub-…'), feedSlot 에 인피드 광고 단위 ID를 넣습니다.
 *        (인피드 'fluid' 레이아웃을 쓰면 feedLayoutKey 도 함께 — 예: '-fb+5w+4e-db+86')
 *     3) 커밋·푸시하면 카드 everyNCards(기본 6)개마다 카드 사이에 인피드 광고가 끼어듭니다.
 *     4) 애드센스 정책상 사이트 소유 확인(ads.txt)과 동의 배너(CMP)가 필요한 지역이 있습니다.
 * ──────────────────────────────────────────────────────────────────────────
 */
export const AD_CONFIG = {
  /** 1줄 스위치 — false 인 동안에는 광고 코드·스크립트·자리 모두 렌더되지 않음 */
  enabled: false,
  /** 애드센스 게시자 ID (예: 'ca-pub-1234567890123456') */
  client: '',
  /** 인피드 광고 단위 ID (숫자) */
  feedSlot: '',
  /** 인피드 fluid 레이아웃 키 (auto/display 광고면 빈 문자열) */
  feedLayoutKey: '',
  /** 카드 몇 개마다 광고를 끼울지 */
  everyNCards: 6,
} as const;

/** 광고를 실제로 그려도 되는 상태인지 (스위치 ON + ID 입력 완료) */
export function isFeedAdsReady(): boolean {
  return Boolean(AD_CONFIG.enabled && AD_CONFIG.client && AD_CONFIG.feedSlot);
}
