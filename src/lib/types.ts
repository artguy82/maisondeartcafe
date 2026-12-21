export type Category = 'brunch' | 'drawing' | 'promotion';

export type GroupKey =
  | 'plate'
  | 'rice'
  | 'pizza'
  | 'pasta'
  | 'dessert'
  | 'coffee'
  | 'healing'
  | 'oneday'
  | 'special'
  | 'exhibition'
  | 'event';

/** Supabase `public.menu_items` 행과 1:1 대응 */
export interface MenuItem {
  id: string;
  category: Category;
  group_key: GroupKey;
  title: string;
  description: string;
  /** 가격 또는 이용 안내 — 비어 있으면 화면에 '가격 미정'으로 표시 */
  price_text: string;
  tag: string;
  image_url: string | null;
  is_visible: boolean;
  is_sample: boolean;
  sort_order: number;
}

/** Supabase `public.site_settings` 1행과 1:1 대응 */
export interface SiteSettings {
  id: number;
  brand_name: string;
  brand_name_en: string;
  address: string;
  hours_weekday: string;
  hours_weekend: string;
  closed_day: string;
  parking: string;
  drawing_note: string;
  /** 네이버 예약 링크 — 비어 있으면 '예약 링크 준비 중' 안내 */
  naver_booking_url: string;
  /** 대표 전화번호 (단체·예약 문의 tel: 링크) */
  contact_phone: string;
}

/** 관리자 편집 시트에서 저장하는 값 (id·is_sample은 저장 로직에서 결정) */
export interface MenuItemFormValues {
  category: Category;
  group_key: GroupKey;
  title: string;
  description: string;
  price_text: string;
  tag: string;
  /** 이미지 주소 — public/images 상대 경로 또는 외부/Supabase Storage URL, 빈 값이면 이미지 없음 */
  image_url: string;
  is_visible: boolean;
  /** null이면 같은 그룹의 마지막 순서 + 10으로 자동 지정 */
  sort_order: number | null;
}

export type SiteSettingsValues = Omit<SiteSettings, 'id'>;

export type AdminTab = 'menu' | 'settings' | 'ai';

export type MenuFilter = 'all' | Category;
